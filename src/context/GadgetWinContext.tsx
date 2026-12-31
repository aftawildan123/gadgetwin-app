"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";
import {
  AUTH_DENIED_MESSAGE,
  isAllowedAdminEmail,
} from "@/lib/auth-allowlist";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
} from "@/lib/firebase";
import {
  CashFlow,
  CashFlowCategory,
  CashFlowType,
  DEFAULT_SETTINGS,
  PhoneUnit,
  StoreSettings,
} from "@/types";
import { CATEGORY_LABELS, generateNextCode, todayISO } from "@/lib/formatters";
import { DEMO_CASH_FLOWS, DEMO_UNITS } from "@/lib/demo-data";

interface GadgetWinContextValue {
  user: User | null;
  loading: boolean;
  /** true sampai snapshot pertama units & cash_flows diterima */
  dataLoading: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  getIdToken: () => Promise<string | null>;
  isDemoMode: boolean;
  units: PhoneUnit[];
  cashFlows: CashFlow[];
  settings: StoreSettings;
  signInGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
  addUnit: (
    unitData: Omit<PhoneUnit, "id" | "unit_code" | "created_at">,
    recordCashOut: boolean
  ) => Promise<PhoneUnit>;
  updateUnit: (unitCode: string, updates: Partial<PhoneUnit>) => Promise<void>;
  markUnitSold: (params: {
    unit: PhoneUnit;
    finalSellPrice: number;
    sellDate: string;
    buyerChannel: string;
    transactionMethod: string;
  }) => Promise<PhoneUnit>;
  markUnitLost: (params: {
    unit: PhoneUnit;
    lossReason: string;
    lossDate: string;
  }) => Promise<void>;
  deleteUnit: (params: {
    unit: PhoneUnit;
    cashFlowIdsToDelete: string[];
  }) => Promise<void>;
  addCashFlow: (params: {
    date: string;
    type: CashFlowType;
    category: CashFlowCategory;
    description: string;
    amount: number;
    unit_code?: string;
  }) => Promise<CashFlow>;
  updateSettings: (newSettings: StoreSettings) => Promise<void>;
  refreshData: () => Promise<void>;
}

const GadgetWinContext = createContext<GadgetWinContextValue | undefined>(
  undefined
);

const LS_UNITS_KEY = "gadgetwin_demo_units_v1";
const LS_CASH_KEY = "gadgetwin_demo_cash_v1";
const LS_SETTINGS_KEY = "gadgetwin_demo_settings_v1";

export function GadgetWinProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [units, setUnits] = useState<PhoneUnit[]>([]);
  const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [unitsReady, setUnitsReady] = useState(false);
  const [cashReady, setCashReady] = useState(false);

  const isDemoMode = !isFirebaseConfigured;

  // Auth listener (fail-closed terhadap allowlist email admin)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      // Load demo data from localStorage
      try {
        const savedUnits = localStorage.getItem(LS_UNITS_KEY);
        const savedCash = localStorage.getItem(LS_CASH_KEY);
        const savedSettings = localStorage.getItem(LS_SETTINGS_KEY);
        setUnits(savedUnits ? JSON.parse(savedUnits) : DEMO_UNITS);
        setCashFlows(savedCash ? JSON.parse(savedCash) : DEMO_CASH_FLOWS);
        if (savedSettings) setSettings(JSON.parse(savedSettings));
      } catch {
        setUnits(DEMO_UNITS);
        setCashFlows(DEMO_CASH_FLOWS);
      }
      setUnitsReady(true);
      setCashReady(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const firebaseAuth = auth;

    // Antisipasi hasil signInWithRedirect bila suatu saat digunakan
    getRedirectResult(firebaseAuth)
      .then(async (res) => {
        if (cancelled || !res?.user) return;
        if (!isAllowedAdminEmail(res.user.email, res.user.emailVerified)) {
          setUser(null);
          setUnits([]);
          setCashFlows([]);
          setUnitsReady(false);
          setCashReady(false);
          setAuthError(AUTH_DENIED_MESSAGE);
          try {
            await firebaseSignOut(firebaseAuth);
          } catch {
            /* abaikan */
          }
        }
      })
      .catch(() => {
        /* abaikan jika tidak ada redirect tertunda */
      });

    const unsub = onAuthStateChanged(firebaseAuth, async (u) => {
      if (cancelled) return;

      if (!u) {
        setUser(null);
        setUnits([]);
        setCashFlows([]);
        setUnitsReady(false);
        setCashReady(false);
        setLoading(false);
        return;
      }

      if (!isAllowedAdminEmail(u.email, u.emailVerified)) {
        setUser(null);
        setUnits([]);
        setCashFlows([]);
        setUnitsReady(false);
        setCashReady(false);
        setAuthError(AUTH_DENIED_MESSAGE);
        try {
          await firebaseSignOut(firebaseAuth);
        } catch {
          /* abaikan */
        }
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      setAuthError(null);
      setUser(u);
      setLoading(false);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  // Firestore real-time listeners (hanya aktif jika user terverifikasi & lolos allowlist)
  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      !db ||
      !user ||
      !isAllowedAdminEmail(user.email, user.emailVerified)
    ) {
      return;
    }

    const unsubUnits = onSnapshot(
      collection(db, "units"),
      (snap) => {
        const list: PhoneUnit[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PhoneUnit, "id">),
        }));
        setUnits(list);
        setUnitsReady(true);
      },
      () => setUnitsReady(true)
    );

    const unsubCash = onSnapshot(
      collection(db, "cash_flows"),
      (snap) => {
        const list: CashFlow[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CashFlow, "id">),
        }));
        setCashFlows(list);
        setCashReady(true);
      },
      () => setCashReady(true)
    );

    const unsubSettings = onSnapshot(doc(db, "settings", "store"), (snap) => {
      if (snap.exists()) {
        setSettings(snap.data() as StoreSettings);
      }
    });

    return () => {
      unsubUnits();
      unsubCash();
      unsubSettings();
    };
  }, [user]);

  const persistDemoUnits = (next: PhoneUnit[]) => {
    setUnits(next);
    if (isDemoMode) localStorage.setItem(LS_UNITS_KEY, JSON.stringify(next));
  };

  const persistDemoCash = (next: CashFlow[]) => {
    setCashFlows(next);
    if (isDemoMode) localStorage.setItem(LS_CASH_KEY, JSON.stringify(next));
  };

  const clearAuthError = () => setAuthError(null);

  const getIdToken = async (): Promise<string | null> => {
    if (!auth?.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  };

  const signInGoogle = async (): Promise<boolean> => {
    if (!auth || !googleProvider) return false;
    setSigningIn(true);
    setAuthError(null);
    try {
      googleProvider.setCustomParameters({ prompt: "select_account" });
      const credential = await signInWithPopup(auth, googleProvider);
      const signedInUser = credential.user;

      if (!isAllowedAdminEmail(signedInUser.email, signedInUser.emailVerified)) {
        setUser(null);
        setUnits([]);
        setCashFlows([]);
        setUnitsReady(false);
        setCashReady(false);
        setAuthError(AUTH_DENIED_MESSAGE);
        await firebaseSignOut(auth);
        return false;
      }

      setAuthError(null);
      setUser(signedInUser);
      return true;
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        return false;
      }
      setAuthError(
        "Gagal masuk dengan Google. Pastikan popup tidak diblokir lalu coba lagi."
      );
      return false;
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    if (!auth) return;
    setAuthError(null);
    setUser(null);
    setUnits([]);
    setCashFlows([]);
    setUnitsReady(false);
    setCashReady(false);
    await firebaseSignOut(auth);
  };

  const addCashFlow: GadgetWinContextValue["addCashFlow"] = async (params) => {
    const trxCode = generateNextCode(
      cashFlows.map((c) => c.trx_code),
      "TRX"
    );
    const newDoc: CashFlow = {
      id: trxCode,
      trx_code: trxCode,
      date: params.date || todayISO(),
      type: params.type,
      category: params.category,
      kategori: CATEGORY_LABELS[params.category] || params.category,
      description: params.description,
      amount: params.amount,
      ...(params.unit_code ? { unit_code: params.unit_code } : {}),
      created_at: new Date().toISOString(),
    };

    if (isDemoMode || !db) {
      persistDemoCash([...cashFlows, newDoc]);
    } else {
      await setDoc(doc(db, "cash_flows", trxCode), newDoc);
    }
    return newDoc;
  };

  const addUnit: GadgetWinContextValue["addUnit"] = async (
    unitData,
    recordCashOut
  ) => {
    const unitCode = generateNextCode(
      units.map((u) => u.unit_code),
      "HP"
    );
    const newUnit: PhoneUnit = {
      ...unitData,
      id: unitCode,
      unit_code: unitCode,
      created_at: new Date().toISOString(),
    };

    if (isDemoMode || !db) {
      persistDemoUnits([newUnit, ...units]);
    } else {
      await setDoc(doc(db, "units", unitCode), newUnit);
    }

    if (recordCashOut) {
      const totalModal = (unitData.buy_price || 0) + (unitData.repair_cost || 0);
      if (totalModal > 0) {
        await addCashFlow({
          date: unitData.buy_date || todayISO(),
          type: "KELUAR",
          category: "BELI_STOK",
          description: `Pembelian stok: ${unitData.brand_model} (${unitCode})`,
          amount: totalModal,
          unit_code: unitCode,
        });
      }
    }

    return newUnit;
  };

  const updateUnit: GadgetWinContextValue["updateUnit"] = async (
    unitCode,
    updates
  ) => {
    if (isDemoMode || !db) {
      const next = units.map((u) =>
        u.unit_code === unitCode ? { ...u, ...updates } : u
      );
      persistDemoUnits(next);
    } else {
      await updateDoc(doc(db, "units", unitCode), updates);
    }
  };

  const markUnitSold: GadgetWinContextValue["markUnitSold"] = async ({
    unit,
    finalSellPrice,
    sellDate,
    buyerChannel,
    transactionMethod,
  }) => {
    const totalModal = (unit.buy_price || 0) + (unit.repair_cost || 0);
    const netProfit = finalSellPrice - totalModal;
    const updates: Partial<PhoneUnit> = {
      status: "SOLD",
      final_sell_price: finalSellPrice,
      sell_date: sellDate,
      net_profit: netProfit,
      buyer_channel: buyerChannel,
      transaction_method: transactionMethod,
      needsAudit: false,
      audit_note: "",
    };

    await updateUnit(unit.unit_code, updates);

    await addCashFlow({
      date: sellDate,
      type: "MASUK",
      category: "JUAL_STOK",
      description: `Penjualan stok: ${unit.brand_model} (${unit.unit_code}) • ${transactionMethod}`,
      amount: finalSellPrice,
      unit_code: unit.unit_code,
    });

    return { ...unit, ...updates };
  };

  const markUnitLost: GadgetWinContextValue["markUnitLost"] = async ({
    unit,
    lossReason,
    lossDate,
  }) => {
    const totalModal = (unit.buy_price || 0) + (unit.repair_cost || 0);
    await updateUnit(unit.unit_code, {
      status: "LOST",
      loss_reason: lossReason,
      sell_date: lossDate,
      net_profit: -totalModal,
    });
  };

  const deleteUnit: GadgetWinContextValue["deleteUnit"] = async ({
    unit,
    cashFlowIdsToDelete,
  }) => {
    const unitDocId = unit.id || unit.unit_code;
    const uniqueCashIds = Array.from(new Set(cashFlowIdsToDelete.filter(Boolean)));

    if (isDemoMode || !db) {
      const nextUnits = units.filter(
        (u) => (u.id || u.unit_code) !== unitDocId && u.unit_code !== unit.unit_code
      );
      const idSet = new Set(uniqueCashIds);
      const nextCash = cashFlows.filter(
        (c) => !idSet.has(c.id || c.trx_code) && !idSet.has(c.trx_code)
      );
      persistDemoUnits(nextUnits);
      persistDemoCash(nextCash);
      return;
    }

    // Eksekusi atomik dengan writeBatch (tidak me-re-index dokumen lain)
    const batch = writeBatch(db);
    batch.delete(doc(db, "units", unitDocId));
    for (const trxId of uniqueCashIds) {
      batch.delete(doc(db, "cash_flows", trxId));
    }
    await batch.commit();
  };

  const updateSettings = async (newSettings: StoreSettings) => {
    setSettings(newSettings);
    if (isDemoMode || !db) {
      localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(newSettings));
    } else {
      await setDoc(doc(db, "settings", "store"), newSettings, { merge: true });
    }
  };

  const refreshData = async () => {
    if (isDemoMode || !db) {
      try {
        const savedUnits = localStorage.getItem(LS_UNITS_KEY);
        const savedCash = localStorage.getItem(LS_CASH_KEY);
        const savedSettings = localStorage.getItem(LS_SETTINGS_KEY);
        if (savedUnits) setUnits(JSON.parse(savedUnits));
        if (savedCash) setCashFlows(JSON.parse(savedCash));
        if (savedSettings) setSettings(JSON.parse(savedSettings));
      } catch {
        // Biarkan data lama tetap tampil
      }
      return;
    }

    if (!user) return;
    const [uSnap, cSnap, sSnap] = await Promise.all([
      getDocs(collection(db, "units")),
      getDocs(collection(db, "cash_flows")),
      getDoc(doc(db, "settings", "store")),
    ]);

    setUnits(
      uSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PhoneUnit, "id">),
      }))
    );
    setCashFlows(
      cSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CashFlow, "id">),
      }))
    );
    if (sSnap.exists()) {
      setSettings(sSnap.data() as StoreSettings);
    }
  };

  return (
    <GadgetWinContext.Provider
      value={{
        user,
        loading,
        dataLoading: loading || !(unitsReady && cashReady),
        signingIn,
        authError,
        clearAuthError,
        getIdToken,
        isDemoMode,
        units,
        cashFlows,
        settings,
        signInGoogle,
        signOut,
        addUnit,
        updateUnit,
        markUnitSold,
        markUnitLost,
        deleteUnit,
        addCashFlow,
        updateSettings,
        refreshData,
      }}
    >
      {children}
    </GadgetWinContext.Provider>
  );
}

export function useGadgetWin() {
  const ctx = useContext(GadgetWinContext);
  if (!ctx) {
    throw new Error("useGadgetWin must be used inside GadgetWinProvider");
  }
  return ctx;
}
