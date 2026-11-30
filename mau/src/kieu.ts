// Kiểu dữ liệu kịch bản — mọi nội dung video nằm trong src/kich-ban.json (sửa file đó, không sửa code).
export type Mau = 'cam' | 'tim' | 'vang' | 'vangChanh' | 'trang';
export type Phong = 'anton' | 'mont' | 'baloo' | 'montNghieng';
export type Vao = 'roi' | 'phong' | 'luot' | 'mo';

export type Canh = {
  nguon: string;          // tên file trong public/canh (A → canh/A.mp4 + canh/A-nguoi.webm)
  tu: number;             // giây bắt đầu trong clip gốc
  luc: number;            // giây bắt đầu trên video
  dai: number;            // độ dài (giây)
  zoom?: [number, number];// phóng từ → đến
  tam?: [number, number]; // tâm phóng (0..1)
  lat?: boolean;          // lật gương
};

type Chung = { luc: number; het: number; lop?: 'sau' | 'truoc'; x?: number; y?: number; co?: number };

export type Chu =
  | (Chung & { kieu: 'tieuDe'; nho?: string; nhoViet?: boolean; to: string; viet?: string; mau: Mau; phong?: Phong; vao?: Vao; icon?: 'viTri' | 'tien' | 'chiaKhoa' | 'nha' })
  | (Chung & { kieu: 'phuDe'; chinh: string; mauChinh?: Mau; phu?: { luc: number; chu: string }[]; nhoTren?: string })
  | (Chung & { kieu: 'soTien'; nho: string; so: number; viet?: string })
  | (Chung & { kieu: 'danhSach'; to: string; mau?: Mau; muc: { luc: number; chu: string }[] })
  | (Chung & { kieu: 'timKiem'; goi?: string; chu: string })
  | (Chung & { kieu: 'anh'; anh: 'bangGia' | 'matBang' | 'nhaPho'; nghieng?: number })
  | (Chung & { kieu: 'icon'; icon: 'viTri' | 'tien' | 'chiaKhoa' | 'nha'; nhan?: string })
  | (Chung & { kieu: 'logo'; ten: string; phu?: string; co?: number })
  | (Chung & { kieu: 'loe' });

export type KichBan = {
  dai: number;
  giong: { file: string; luc: number; vol?: number }[];
  nhac?: { file: string; vol: number };
  canh: Canh[];
  chu: Chu[];
  sfx: { file: string; luc: number; vol?: number }[];
};
