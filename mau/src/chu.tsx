import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig, Easing, random } from 'remotion';
import { HO } from './font';
import type { Chu, Mau, Phong, Vao } from './kieu';

// ===== Bảng màu chữ khối (đo từ khung gốc của mẫu) =====
// mat: dải màu mặt chữ trên→dưới · khoi: màu khối 3D · vien: viền sáng mép chữ · bong: ánh bóng trên
export const MAU: Record<Mau, { grad: string[]; khoi: string; vien: string; sau: number; bong: number }> = {
  cam: { grad: ['#ffffff', '#ffe3d6', '#f9a27c', '#ef6a3a'], khoi: '#7c2a12', vien: 'rgba(255,240,232,0.9)', sau: 0.035, bong: 0.55 },
  tim: { grad: ['#f6efff', '#c9a2ff', '#9a55ff', '#7428e8'], khoi: '#34107f', vien: 'rgba(236,224,255,0.95)', sau: 0.075, bong: 0.7 },
  vang: { grad: ['#fff4df', '#ffd39a', '#f7a24a', '#e2801f'], khoi: '#6e3a0e', vien: 'rgba(255,244,226,0.9)', sau: 0.07, bong: 0.6 },
  vangChanh: { grad: ['#fff86a', '#ffee00', '#ffdd00', '#ffc800'], khoi: '#6b5300', vien: 'rgba(255,255,200,0.6)', sau: 0.02, bong: 0.25 },
  trang: { grad: ['#ffffff', '#ffffff', '#f2f2f2', '#dedede'], khoi: '#4a4a4a', vien: 'rgba(255,255,255,0.9)', sau: 0.04, bong: 0.3 },
};

const PHONG: Record<Phong, React.CSSProperties> = {
  anton: { fontFamily: HO.anton, fontWeight: 400, letterSpacing: '-0.01em', lineHeight: 0.92 },
  mont: { fontFamily: HO.mont, fontWeight: 900, letterSpacing: '-0.035em', lineHeight: 0.9 },
  montNghieng: { fontFamily: HO.montNghieng, fontStyle: 'italic', fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 0.9 },
  baloo: { fontFamily: HO.baloo, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 0.85 },
};

// Chữ khối 3D bóng: khối đùn xuống-phải (nhiều lớp) + mặt chuyển màu + ánh bóng chéo + viền sáng mép
export const ChuKhoi: React.FC<{ chu: string; co: number; mau: Mau; phong?: Phong; style?: React.CSSProperties; cheo?: boolean; quet?: number }> = ({ chu, co, mau, phong = 'anton', style, cheo, quet }) => {
  const m = MAU[mau];
  const base: React.CSSProperties = { ...PHONG[phong], fontSize: co, whiteSpace: 'nowrap', ...style };
  const n = Math.max(2, Math.round(co * m.sau));
  const khoi: string[] = [];
  for (let i = 1; i <= n; i++) khoi.push(`${(i * 0.45).toFixed(1)}px ${i}px 0 ${m.khoi}`);
  khoi.push(`${n * 0.5}px ${n + 8}px 26px rgba(0,0,0,0.5)`);
  const mat = cheo
    ? `linear-gradient(115deg, #ffffff 0%, #fff6e0 30%, ${m.grad[2]} 58%, ${m.grad[3]} 100%)`
    : `linear-gradient(180deg, ${m.grad[0]} 0%, ${m.grad[1]} 34%, ${m.grad[2]} 68%, ${m.grad[3]} 100%)`;
  const bong = `linear-gradient(160deg, rgba(255,255,255,${m.bong}) 0%, rgba(255,255,255,${m.bong * 0.35}) 38%, rgba(255,255,255,0) 52%)`;
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div style={{ ...base, color: m.khoi, textShadow: khoi.join(','), WebkitTextStroke: `${Math.max(2, co * 0.012)}px ${m.khoi}` }}>{chu}</div>
      <div style={{ ...base, position: 'absolute', left: 0, top: 0, backgroundImage: `${bong}, ${mat}`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', WebkitTextStroke: `${Math.max(1.5, co * 0.008)}px ${m.vien}` }}>{chu}</div>
      {quet !== undefined && quet > 0 && quet < 1 && (
        // vệt sáng chéo quét qua mặt chữ
        <div style={{ ...base, position: 'absolute', left: 0, top: 0, color: 'transparent', WebkitBackgroundClip: 'text', backgroundClip: 'text', backgroundImage: 'linear-gradient(105deg, rgba(255,255,255,0) 42%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 58%)', backgroundSize: '300% 100%', backgroundPosition: `${(1 - quet) * 100}% 0`, backgroundRepeat: 'no-repeat', mixBlendMode: 'screen' }}>{chu}</div>
      )}
    </div>
  );
};

const bongNho = '0 0 3px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.9), 0 0 14px rgba(0,0,0,0.75), 0 0 34px rgba(0,0,0,0.45)';
const ease = Easing.bezier(0.16, 1, 0.3, 1); // ease-out mạnh như CapCut
const kep = (f: number, x: number[], y: number[], e = ease) => interpolate(f, x, y, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e });

// ===== Hiệu ứng vào (đo từ mẫu ở 30 khung/giây) =====
// roi   : chữ khối từ trên khung rơi xuống, hơi to hơn rồi về đúng cỡ (TÌM MUA)
// phong : chữ khối từ rất nhỏ ở xa bay tới, phóng to về đúng cỡ (CHO BẠN, QUAN TRỌNG)
// luot  : trượt ngang từ trái, nhoè chuyển động mạnh (TÀI SẢN LỚN, Lý do)
const useVaoChuKhoi = (vao: Vao, tre = 0) => {
  const f = useCurrentFrame() - tre;
  const o = kep(f, [0, 3], [0, 1], Easing.linear);
  switch (vao) {
    case 'roi': {
      const y = kep(f, [0, 13], [-420, 0]);
      const sc = kep(f, [0, 13], [1.25, 1]);
      const nhoe = kep(f, [0, 9], [14, 0]);
      return { transform: `translateY(${y}px) scale(${sc})`, opacity: o, filter: nhoe > 0.2 ? `blur(${nhoe}px)` : undefined };
    }
    case 'phong': {
      const sc = kep(f, [0, 15], [0.12, 1]);
      const y = kep(f, [0, 15], [-240, 0]);
      return { transform: `translateY(${y}px) scale(${sc})`, opacity: o };
    }
    case 'luot': {
      const x = kep(f, [0, 8], [-700, 0]);
      const nhoe = kep(f, [0, 8], [30, 0]);
      return { transform: `translateX(${x}px) scaleX(${kep(f, [0, 8], [1.35, 1])})`, opacity: o, filter: nhoe > 0.2 ? `blur(${nhoe}px)` : undefined, transformOrigin: 'left center' };
    }
    default:
      return { transform: `scale(${kep(f, [0, 10], [1.15, 1])})`, opacity: kep(f, [0, 8], [0, 1]) };
  }
};

// Ra kiểu "bay đi": thu nhỏ + rơi xuống sau lưng người + mờ (9 khung cuối)
const useBayDi = (so = 9) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const t = kep(f, [d - so, d], [0, 1], Easing.in(Easing.cubic));
  if (t <= 0) return {};
  return { transform: `translateY(${t * 200}px) scale(${1 - t * 0.65})`, opacity: 1 - t, filter: `blur(${t * 6}px)` };
};

// Ra kiểu phụ đề: nhoè + trượt nhẹ sang phải (5 khung cuối)
const useRa = (so = 5) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const t = kep(f, [d - so, d], [0, 1], Easing.in(Easing.quad));
  if (t <= 0) return {};
  return { transform: `translateX(${t * 50}px)`, opacity: 1 - t, filter: `blur(${t * 12}px)` };
};

const lop = (a: React.CSSProperties, b: React.CSSProperties): React.CSSProperties => ({
  ...a, ...b,
  transform: [a.transform, b.transform].filter(Boolean).join(' ') || undefined,
  opacity: ((a.opacity as number) ?? 1) * ((b.opacity as number) ?? 1),
  filter: [a.filter, b.filter].filter(Boolean).join(' ') || undefined,
});

const useMo = (tre: number, dai = 6) => kep(useCurrentFrame() - tre, [0, dai], [0, 1], Easing.out(Easing.quad));

// Chữ viết tay: mờ dần vào + nhoè → nét (giống mẫu), nét dày nhờ viền cùng màu
const ChuViet: React.FC<{ chu: string; co: number; tre: number; style?: React.CSSProperties; dancing?: boolean }> = ({ chu, co, tre, style, dancing }) => {
  const f = useCurrentFrame() - tre;
  const o = kep(f, [0, 7], [0, 1], Easing.out(Easing.quad));
  const nhoe = kep(f, [0, 7], [8, 0]);
  return (
    <div style={{ fontFamily: dancing ? HO.dancing : HO.vibes, fontWeight: dancing ? 700 : 400, fontSize: co, lineHeight: 1, color: '#fff', WebkitTextStroke: dancing ? undefined : `${co * 0.018}px #fff`, textShadow: '0 3px 10px rgba(0,0,0,0.45)', whiteSpace: 'nowrap', opacity: o, filter: nhoe > 0.2 ? `blur(${nhoe}px)` : undefined, ...style }}>
      {chu}
    </div>
  );
};

// Chữ nhỏ dẫn (Khi bạn / Họ có thể / Vậy điều gì): Montserrat, to, khít chữ
const ChuDan: React.FC<{ chu: string; co: number; manh?: boolean; style?: React.CSSProperties }> = ({ chu, co, manh, style }) => {
  const f = useCurrentFrame();
  const o = kep(f, [0, 6], [0, 1], Easing.out(Easing.quad));
  return (
    <div style={{ fontFamily: HO.mont, fontWeight: manh ? 400 : 500, fontSize: co, letterSpacing: '-0.03em', lineHeight: 1, color: '#fff', textShadow: '0 2px 6px rgba(0,0,0,0.55), 0 0 2px rgba(0,0,0,0.35)', whiteSpace: 'nowrap', opacity: o, filter: o < 0.95 ? `blur(${(1 - o) * 6}px)` : undefined, ...style }}>
      {chu}
    </div>
  );
};

// ===== Làm màu: loé sáng khi chữ đập + hạt lấp lánh =====
const MAU_SANG: Record<Mau, string> = { cam: '255,170,120', tim: '190,140,255', vang: '255,210,130', vangChanh: '255,240,90', trang: '255,255,255' };
const LoeDap: React.FC<{ tre: number; mau: Mau; rong: number; cao: number }> = ({ tre, mau, rong, cao }) => {
  const f = useCurrentFrame() - tre;
  if (f < 0 || f > 16) return null;
  const k = f < 2 ? f / 2 : Math.exp(-(f - 2) / 3.5);
  const c = MAU_SANG[mau];
  return (
    <div style={{ position: 'absolute', left: -rong * 0.5, right: -rong * 0.5, top: -cao * 1.2, bottom: -cao * 1.2, pointerEvents: 'none', mixBlendMode: 'screen' }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 50% 40% at 50% 50%, rgba(255,255,255,${0.75 * k}) 0%, rgba(${c},${0.5 * k}) 35%, rgba(${c},0) 70%)` }} />
      <div style={{ position: 'absolute', left: '-20%', right: '-20%', top: '50%', height: 10 + 20 * k, transform: `translateY(-50%) scaleX(${0.4 + (1 - k) * 0.8})`, background: `linear-gradient(90deg, transparent, rgba(255,255,255,${k}), rgba(${c},${k * 0.8}) 70%, transparent)`, filter: 'blur(5px)' }} />
    </div>
  );
};

const NgoiSao: React.FC<{ co: number; mo: number; xoay: number }> = ({ co, mo, xoay }) => (
  <svg width={co} height={co} viewBox="-10 -10 20 20" style={{ position: 'absolute', left: -co / 2, top: -co / 2, opacity: mo, transform: `rotate(${xoay}deg)`, filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.9))' }}>
    <path d="M0,-10 C1,-2 2,-1 10,0 C2,1 1,2 0,10 C-1,2 -2,1 -10,0 C-2,-1 -1,-2 0,-10Z" fill="#fff" />
  </svg>
);
const LapLanh: React.FC<{ tre: number; rong: number; cao: number; hat: string }> = ({ tre, rong, cao, hat }) => {
  const f = useCurrentFrame() - tre;
  if (f < 0) return null;
  return (
    <>
      {Array.from({ length: 12 }).map((_, i) => {
        const r = (k: string) => random(`${hat}-${i}-${k}`);
        const bd = r('t') * 30;
        const g = f - bd;
        if (g < 0 || g > 24) return null;
        const mo = Math.sin((g / 24) * Math.PI);
        const x = (r('x') * 1.2 - 0.1) * rong;
        const y = (r('y') * 1.4 - 0.2) * cao - g * 1.2;
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y }}>
            <NgoiSao co={14 + r('c') * 30} mo={mo} xoay={g * 6} />
          </div>
        );
      })}
    </>
  );
};

// ===== 1. Tiêu đề 3 lớp: chữ dẫn + CHỮ KHỐI + chữ viết tay =====
const TieuDe: React.FC<Extract<Chu, { kieu: 'tieuDe' }>> = (c) => {
  const co = c.co ?? 170;
  const f = useCurrentFrame();
  const vao = useVaoChuKhoi(c.vao ?? 'roi', 4);
  const ra = useBayDi();
  // cả cụm trôi nhẹ từ trên xuống lúc vào (khung 0–14) rồi phồng rất chậm khi đứng
  const cumY = kep(f, [0, 14], [-90, 0]);
  const tho = 1 + Math.max(0, f - 14) * 0.0009;
  const manh = c.phong === 'baloo';
  const vaoXong = 4 + ((c.vao ?? 'roi') === 'phong' ? 13 : (c.vao ?? 'roi') === 'luot' ? 7 : 11);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: c.y ?? 250, display: 'flex', justifyContent: 'center', ...lop({ transform: `translateY(${cumY}px) scale(${tho})` }, ra) }}>
      <div style={{ position: 'relative', transform: `translateX(${(c.x ?? 540) - 540}px)` }}>
        <div style={{ ...vao, filter: [vao.filter, `drop-shadow(0 0 ${co * 0.16}px rgba(${MAU_SANG[c.mau]},0.45))`].filter(Boolean).join(' ') }}>
          <ChuKhoi chu={c.to} co={co} mau={c.mau} phong={c.phong} cheo={c.phong === 'montNghieng'} quet={kep(f, [20, 36], [0, 1], Easing.inOut(Easing.quad))} />
        </div>
        <LoeDap tre={vaoXong} mau={c.mau} rong={co * c.to.length * 0.5} cao={co} />
        <LapLanh tre={vaoXong} rong={co * c.to.length * 0.5} cao={co} hat={c.to} />
        {c.nho && !c.nhoViet && (
          <ChuDan chu={c.nho} co={co * (manh ? 0.56 : 0.4)} manh={manh} style={{ position: 'absolute', left: co * 0.02, top: -co * (manh ? 0.5 : 0.3) }} />
        )}
        {c.nho && c.nhoViet && (
          <ChuViet chu={c.nho} co={co * 0.5} tre={0} dancing style={{ position: 'absolute', left: -co * 0.08, top: -co * 0.55, transform: 'rotate(-7deg)' }} />
        )}
        {c.icon && (
          <div style={{ position: 'absolute', right: -co * 0.78, top: -co * 0.05 }}>
            <Icon loai={c.icon} co={co * 0.8} tre={10} />
          </div>
        )}
        {c.viet && <ChuViet chu={c.viet} co={co * 0.5} tre={2} style={{ position: 'absolute', right: -co * 0.12, bottom: -co * 0.36 }} />}
      </div>
    </div>
  );
};

// ===== 2. Phụ đề: chữ chính + dòng phụ chạy theo lời; vào = trượt ngang nhoè, ra = nhoè =====
const PhuDe: React.FC<Extract<Chu, { kieu: 'phuDe' }>> = (c) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const co = (c.co ?? 60) * 1.08;
  const ra = useRa();
  const x0 = kep(f, [0, 6], [-70, 0]);
  const nhoe = kep(f, [0, 6], [14, 0]);
  const o = kep(f, [0, 3], [0, 1], Easing.linear);
  const phuHien = (c.phu ?? []).filter((p) => (p.luc - c.luc) * fps <= f).pop();
  const fPhu = phuHien ? f - (phuHien.luc - c.luc) * fps : 0;
  const mauChinh = c.mauChinh ? MAU[c.mauChinh] : null;
  const chu: React.CSSProperties = { fontFamily: HO.mont, fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap', textShadow: bongNho };
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: c.y ?? 1170, display: 'flex', flexDirection: 'column', alignItems: 'center', ...ra }}>
      <div style={{ transform: `translateX(${(c.x ?? 540) - 540}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {c.nhoTren && <div style={{ ...chu, fontWeight: 600, fontSize: co * 0.55, color: '#fff', marginBottom: 2 }}>{c.nhoTren}</div>}
        <div
          style={{
            ...chu, fontSize: co, lineHeight: 1.05,
            ...(mauChinh
              ? { fontStyle: 'italic', textShadow: 'none', backgroundImage: `linear-gradient(180deg, #fffaf0 0%, ${mauChinh.grad[0]} 30%, ${mauChinh.grad[1]} 65%, ${mauChinh.grad[2]})`, WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 2px 1px rgba(0,0,0,0.75)) drop-shadow(0 0 5px rgba(0,0,0,0.45))' }
              : { color: '#fff' }),
            transform: `translateX(${x0}px)`, opacity: o, ...(nhoe > 0.2 && !mauChinh ? { filter: `blur(${nhoe}px)` } : {}),
          }}
        >
          {c.chinh}
        </div>
        {phuHien && (
          <div
            key={phuHien.chu}
            style={{
              ...chu, fontWeight: 500, fontSize: co * 0.6, color: '#fff', marginTop: -co * 0.08,
              opacity: kep(fPhu, [0, 4], [0, 1], Easing.linear), transform: `translateX(${kep(fPhu, [0, 6], [-40, 0])}px)`,
              filter: fPhu < 5 ? `blur(${kep(fPhu, [0, 5], [10, 0])}px)` : undefined,
            }}
          >
            {phuHien.chu}
          </div>
        )}
      </div>
    </div>
  );
};

// ===== 3. Số tiền đếm nhảy =====
const dinhDang = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const SoTien: React.FC<Extract<Chu, { kieu: 'soTien' }>> = (c) => {
  const f = useCurrentFrame();
  const co = c.co ?? 118;
  const ra = useRa();
  const p = interpolate(f, [2, 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const vao = useVaoChuKhoi('phong', 0);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: c.y ?? 1200, display: 'flex', justifyContent: 'center', ...ra }}>
      <div style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: -co * 0.42, textAlign: 'center', fontFamily: HO.sans, fontWeight: 700, fontSize: co * 0.34, color: '#fff', textShadow: bongNho }}>{c.nho}</div>
        <div style={vao}>
          <ChuKhoi chu={dinhDang(c.so * p)} co={co} mau="vang" phong="anton" />
        </div>
        {c.viet && <ChuViet chu={c.viet} co={co * 0.42} tre={10} style={{ position: 'absolute', right: co * 0.4, bottom: -co * 0.42 }} />}
        <div style={{ position: 'absolute', right: -co * 0.05, bottom: -co * 0.5 }}>
          <Icon loai="tien" co={co * 0.5} tre={12} />
        </div>
      </div>
    </div>
  );
};

// ===== 4. "Là" + danh sách hiện dần =====
const DanhSach: React.FC<Extract<Chu, { kieu: 'danhSach' }>> = (c) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const co = c.co ?? 150;
  const vao = useVaoChuKhoi('phong', 0);
  const ra = useRa();
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: c.y ?? 1000, ...ra }}>
      <div style={{ position: 'absolute', left: c.x ?? 70, top: 0, ...vao }}>
        <ChuKhoi chu={c.to} co={co} mau={c.mau ?? 'tim'} phong="mont" />
      </div>
      <div style={{ position: 'absolute', left: (c.x ?? 70) + co * 1.55, top: -co * 0.08, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {c.muc.map((m, i) => {
          const fm = f - (m.luc - c.luc) * fps;
          if (fm < 0) return null;
          const o = Math.min(1, fm / 4);
          return (
            <div key={i} style={{ fontFamily: HO.sans, fontWeight: 600, fontSize: co * 0.34, color: '#fff', textShadow: bongNho, opacity: o, transform: `translateX(${(1 - o) * -24}px)`, marginLeft: i * co * 0.12, whiteSpace: 'nowrap' }}>
              {m.chu}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ===== 5. Thanh tìm kiếm gõ chữ =====
const TimKiem: React.FC<Extract<Chu, { kieu: 'timKiem' }>> = (c) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ra = useRa();
  const sp = spring({ frame: f, fps, config: { damping: 13, stiffness: 200 } });
  const soKyTu = Math.floor(interpolate(f, [8, 8 + c.chu.length * 1.6], [0, c.chu.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const nhay = Math.floor(f / 8) % 2 === 0;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: c.y ?? 1130, display: 'flex', flexDirection: 'column', alignItems: 'center', ...ra }}>
      {c.goi && <div style={{ fontFamily: HO.sans, fontWeight: 500, fontSize: 40, color: '#fff', textShadow: bongNho, marginBottom: 14, opacity: Math.min(1, f / 4) }}>{c.goi}</div>}
      <div style={{ width: 640, height: 96, borderRadius: 60, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 34px', gap: 22, boxShadow: '0 14px 40px rgba(0,0,0,0.35)', transform: `scale(${0.6 + sp * 0.4})`, opacity: Math.min(1, f / 3) }}>
        <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#5f6368" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
        <div style={{ flex: 1, fontFamily: HO.sans, fontWeight: 500, fontSize: 44, color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden' }}>
          {c.chu.slice(0, soKyTu)}
          <span style={{ opacity: nhay ? 1 : 0, color: '#1a73e8' }}>|</span>
        </div>
        <svg width="40" height="46" viewBox="0 0 24 24" fill="#5f6368"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="#5f6368" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
      </div>
    </div>
  );
};

// ===== 6. Ảnh minh hoạ bật lên (bảng giá / mặt bằng) =====
const BangGia: React.FC = () => {
  const hang = [
    ['A-1203', '50,2', '5.120.000.000', '#e8f5e9'],
    ['A-1508', '50,0', '5.480.000.000', '#fff8e1'],
    ['B-0912', '50,4', '6.250.000.000', '#ffebee'],
    ['B-1810', '50,1', '7.090.000.000', '#e8f5e9'],
    ['C-2205', '50,3', '7.860.000.000', '#fff8e1'],
    ['C-2702', '50,0', '7.950.000.000', '#ffebee'],
  ];
  return (
    <div style={{ width: 640, background: '#fff', borderRadius: 10, overflow: 'hidden', fontFamily: HO.sans, fontSize: 20, color: '#222' }}>
      <div style={{ background: '#c62828', color: '#fff', fontWeight: 700, padding: '10px 16px', fontSize: 22 }}>BẢNG GIÁ CĂN HỘ — ĐỢT 1</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr 1.6fr', background: '#ffd54f', fontWeight: 700, padding: '8px 16px' }}>
        <span>Mã căn</span><span>DT (m²)</span><span>Giá bán (VNĐ)</span>
      </div>
      {hang.map((h, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr 1.6fr', background: h[3], padding: '7px 16px', borderTop: '1px solid #ddd', fontWeight: 500 }}>
          <span>{h[0]}</span><span>{h[1]}</span><span style={{ color: '#b71c1c', fontWeight: 700 }}>{h[2]}</span>
        </div>
      ))}
    </div>
  );
};

const MatBang: React.FC = () => (
  <div style={{ width: 640, height: 400, background: '#f4f1e8', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
    <svg width="640" height="400" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#e9efe0" />
      <path d="M0 300 Q 200 250 320 290 T 640 260 L640 400 L0 400Z" fill="#9cc9e6" />
      <path d="M60 0 L 90 400 M 0 120 L 640 160 M 380 0 L 360 400" stroke="#fff" strokeWidth="16" />
      {Array.from({ length: 18 }).map((_, i) => {
        const x = 110 + (i % 6) * 40 + (i > 11 ? 290 : 0), y = 20 + Math.floor(i / 6) * 32;
        return <rect key={i} x={i > 11 ? x - 270 : x} y={i > 11 ? y + 150 : y} width="32" height="24" rx="3" fill={['#ef9a9a', '#ffe082', '#a5d6a7'][i % 3]} stroke="#8d6e63" />;
      })}
      {Array.from({ length: 8 }).map((_, i) => <rect key={'b' + i} x={400 + (i % 4) * 55} y={30 + Math.floor(i / 4) * 60} width="44" height="44" rx="4" fill="#cfd8dc" stroke="#607d8b" />)}
      <circle cx="520" cy="210" r="34" fill="#81c784" /><circle cx="200" cy="215" r="26" fill="#81c784" />
    </svg>
    <div style={{ position: 'absolute', left: 14, top: 10, background: '#1b5e20', color: '#fff', fontFamily: HO.sans, fontWeight: 700, fontSize: 20, padding: '4px 12px', borderRadius: 6 }}>MẶT BẰNG TỔNG THỂ</div>
  </div>
);

const Anh: React.FC<Extract<Chu, { kieu: 'anh' }>> = (c) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = spring({ frame: f, fps, config: { damping: 12, stiffness: 140 } });
  const ra = useRa();
  return (
    <div style={{ position: 'absolute', left: c.x ?? 40, top: c.y ?? 1320, transformOrigin: 'bottom left', transform: `translateY(${(1 - sp) * 500}px) rotate(${(c.nghieng ?? -3) * sp}deg) scale(${c.co ?? 1})`, ...{ opacity: ra.opacity, filter: ra.filter } }}>
      <div style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.5)', borderRadius: 12, border: '4px solid #fff' }}>
        {c.anh === 'bangGia' ? <BangGia /> : <MatBang />}
      </div>
    </div>
  );
};

// ===== 7. Icon nhỏ (vẽ nét) =====
export const Icon: React.FC<{ loai: 'viTri' | 'tien' | 'chiaKhoa' | 'nha'; co: number; tre?: number; nhan?: string }> = ({ loai, co, tre = 0, nhan }) => {
  const f = useCurrentFrame() - tre;
  const { fps } = useVideoConfig();
  const sp = spring({ frame: f, fps, config: { damping: 9, stiffness: 180 } });
  const ve = interpolate(f, [0, 14], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const net = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, pathLength: 1, strokeDasharray: 1, strokeDashoffset: ve };
  let svg: React.ReactNode;
  if (loai === 'viTri')
    svg = (
      <div style={{ width: co, height: co, borderRadius: co, background: 'linear-gradient(180deg,#b57bff,#6a1fe0)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(106,31,224,0.6)' }}>
        <svg width={co * 0.55} height={co * 0.55} viewBox="0 0 24 24"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="#fff" /><circle cx="12" cy="10" r="2.6" fill="#7a2ff0" /></svg>
      </div>
    );
  else if (loai === 'tien')
    svg = (
      <svg width={co} height={co} viewBox="0 0 24 24" stroke="#ffd36b" {...{}}>
        <path {...net} d="M9 3h6l-1.5 3h-3z" /><path {...net} d="M10.5 6C6 8 4 12 4 15.5 4 19 7 21 12 21s8-2 8-5.5C20 12 18 8 13.5 6" /><path {...net} d="M12 10v8M14 11.5c-.5-.8-1.3-1-2-1-1.2 0-2 .6-2 1.5 0 2 4 1 4 3 0 .9-.9 1.5-2 1.5-.8 0-1.6-.3-2-1" />
      </svg>
    );
  else if (loai === 'chiaKhoa')
    svg = (
      <svg width={co} height={co} viewBox="0 0 24 24" stroke="#ffd84a">
        <circle {...net} cx="7" cy="7" r="3.2" /><path {...net} d="M9.3 9.3 16 16M13 13l1.6-1.6M14.6 14.6l1.6-1.6" /><path {...net} d="M12.5 21v-4.5l4.5-3.8 4.5 3.8V21z" /><path {...net} d="M15.8 21v-2.4h2.4V21" />
      </svg>
    );
  else
    svg = (
      <div style={{ width: co, height: co, borderRadius: co, background: 'linear-gradient(180deg,#b57bff,#6a1fe0)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(106,31,224,0.6)' }}>
        <svg width={co * 0.58} height={co * 0.58} viewBox="0 0 24 24" stroke="#fff">
          <path {...net} strokeWidth={2.4} d="M3 11 12 4l9 7" /><path {...net} strokeWidth={2.4} d="M5 10v10h14V10" /><path {...net} strokeWidth={2.4} d="M10 20v-5h4v5" />
        </svg>
      </div>
    );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${Math.max(0, sp)})`, opacity: f < 0 ? 0 : 1 }}>
      {svg}
      {nhan && <div style={{ marginTop: 6, fontFamily: HO.sans, fontWeight: 700, fontSize: co * 0.3, color: '#fff', background: 'linear-gradient(180deg,#b57bff,#6a1fe0)', padding: '2px 12px', borderRadius: 20 }}>{nhan}</div>}
    </div>
  );
};

const IconRieng: React.FC<Extract<Chu, { kieu: 'icon' }>> = (c) => {
  const ra = useRa();
  return (
    <div style={{ position: 'absolute', left: (c.x ?? 540) - (c.co ?? 110) / 2, top: c.y ?? 900, ...ra }}>
      <Icon loai={c.icon} co={c.co ?? 110} nhan={c.nhan} />
    </div>
  );
};

// ===== 8. Logo dự án lớn (đặt sau người) =====
const Logo: React.FC<Extract<Chu, { kieu: 'logo' }>> = (c) => {
  const f = useCurrentFrame();
  const vao = useVaoChuKhoi('mo');
  const ra = useRa();
  const xanh = '#1d6a3c';
  const la = (lat: number) =>
    Array.from({ length: 8 }).map((_, i) => {
      const a = (-80 + i * 17) * (Math.PI / 180);
      const r = 150;
      const x = 200 + lat * Math.cos(a) * r, y = 210 + Math.sin(a) * r;
      return <ellipse key={i} cx={x} cy={y} rx="11" ry="24" fill={xanh} transform={`rotate(${lat * (-80 + i * 17) + (lat > 0 ? 30 : -30)} ${x} ${y})`} />;
    });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: c.y ?? 150, display: 'flex', flexDirection: 'column', alignItems: 'center', ...lop(vao, ra) }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${c.co ?? 1})`, transformOrigin: '50% 0' }}>
      <svg width="400" height="380" viewBox="0 0 400 380" style={{ transform: `scale(${1 + f * 0.0012})` }}>
        {la(1)}{la(-1)}
        <path d="M150 300 L150 170 L200 120 L250 170 L250 300" fill="none" stroke={xanh} strokeWidth="10" />
        <path d="M175 300 V190 M200 300 V150 M225 300 V190" stroke={xanh} strokeWidth="9" />
      </svg>
      <div style={{ fontFamily: "'Times New Roman', serif", fontSize: 40, letterSpacing: 10, color: xanh, marginTop: -30 }}>{c.phu ?? 'DỰ ÁN'}</div>
      <div style={{ fontFamily: "'Times New Roman', serif", fontWeight: 700, fontSize: 112, color: xanh, lineHeight: 1, textShadow: '0 2px 10px rgba(255,255,255,0.4)' }}>{c.ten}</div>
      </div>
    </div>
  );
};

// ===== 9. Loé sáng chuyển cảnh =====
const Loe: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const k = interpolate(f, [0, durationInFrames * 0.35, durationInFrames], [0, 1, 0], { extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen' }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 42%, rgba(255,255,255,${k}) 0%, rgba(255,250,235,${k * 0.7}) 22%, rgba(255,255,255,0) ${30 + k * 50}%)` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: '42%', height: 24 * k + 2, transform: 'translateY(-50%)', background: `linear-gradient(90deg, transparent, rgba(255,255,255,${k}), transparent)`, filter: 'blur(6px)' }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: 40 * k + 2, transform: 'translateX(-50%)', background: `linear-gradient(180deg, transparent, rgba(255,255,255,${k}), transparent)`, filter: 'blur(10px)' }} />
    </div>
  );
};

export const MotChu: React.FC<{ c: Chu }> = ({ c }) => {
  switch (c.kieu) {
    case 'tieuDe': return <TieuDe {...c} />;
    case 'phuDe': return <PhuDe {...c} />;
    case 'soTien': return <SoTien {...c} />;
    case 'danhSach': return <DanhSach {...c} />;
    case 'timKiem': return <TimKiem {...c} />;
    case 'anh': return <Anh {...c} />;
    case 'icon': return <IconRieng {...c} />;
    case 'logo': return <Logo {...c} />;
    case 'loe': return <Loe />;
  }
};
