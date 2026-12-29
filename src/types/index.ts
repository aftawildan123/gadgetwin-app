export type DeviceCategory = "ios" | "android";
export type UnitStatus = "READY" | "SOLD" | "LOST";

export interface SpecsIOS {
  signal_status: string;
  battery_health: string;
  three_u_tools: string;
  face_id: string;
  true_tone: string;
}

export interface SpecsAndroid {
  ram: string;
  warranty: string;
  screen_condition: string;
  fingerprint_nfc: string;
  battery_condition: string;
}

export interface PhoneUnit {
  id?: string;
  unit_code: string; // e.g., "HP-001"
  brand_model: string;
  category: DeviceCategory;
  imei?: string;
  color?: string;
  storage?: string;
  completeness?: string;
  condition_notes?: string;
  buy_date: string; // ISO YYYY-MM-DD
  buy_price: number;
  repair_cost: number;
  target_price?: number;
  sell_date?: string; // ISO YYYY-MM-DD
  final_sell_price?: number;
  net_profit?: number | null;
  status: UnitStatus;
  loss_reason?: string;
  needsAudit?: boolean;
  audit_note?: string;
  images: string[];
  framed_image_url?: string;
  specs_ios?: SpecsIOS;
  specs_android?: SpecsAndroid;
  buyer_channel?: string;
  transaction_method?: string;
  instagram_post_id?: string;
  ig_permalink?: string;
  created_at: string;
}

export type CashFlowType = "MASUK" | "KELUAR";

export type CashFlowCategory =
  | "MODAL_AWAL"
  | "TAMBAHAN_MODAL"
  | "UTANG_MODAL"
  | "BAYAR_UTANG"
  | "BELI_STOK"
  | "JUAL_STOK"
  | "OPERASIONAL"
  | "ASET"
  | "PRIVE";

export interface CashFlow {
  id?: string;
  trx_code: string; // e.g., "TRX-001"
  date: string; // ISO YYYY-MM-DD
  type: CashFlowType;
  category: CashFlowCategory;
  kategori?: string;
  description: string;
  amount: number;
  unit_code?: string;
  created_at: string;
}

export interface StoreSettings {
  whatsapp: string;
  location: string;
  footer_note: string;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  whatsapp: "0812-5934-2981",
  location: "Kota Batu / COD Malang Raya",
  footer_note: "Bisa Rekber Shopee (By Request)",
};
