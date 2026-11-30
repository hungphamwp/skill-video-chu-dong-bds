import React from 'react';
import { AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { MotChu } from './chu';
import { napFont } from './font';
import type { Canh, KichBan } from './kieu';
import kb from './kich-ban.json';

napFont();
const KB = kb as KichBan;

// Một cảnh quay (chỉ hình; phóng/rung/chuyển cảnh do "máy quay" bên dưới lo cho cả khung)
const MotCanh: React.FC<{ c: Canh; nguoi?: boolean }> = ({ c, nguoi }) => {
  const { fps } = useVideoConfig();
  const src = staticFile(`canh/${c.nguon}${nguoi ? '-nguoi.webm' : '.mp4'}`);
  return (
    <AbsoluteFill style={{ transform: c.lat ? 'scaleX(-1)' : undefined, filter: 'sepia(0.14) contrast(1.08) saturate(1.15) brightness(1.02)' }}>
      <OffthreadVideo src={src} startFrom={Math.round(c.tu * fps)} muted transparent={nguoi} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </AbsoluteFill>
  );
};

const LopCanh: React.FC<{ nguoi?: boolean }> = ({ nguoi }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {KB.canh.map((c, i) => (
        <Sequence key={i} from={Math.round(c.luc * fps)} durationInFrames={Math.round(c.dai * fps)}>
          <MotCanh c={c} nguoi={nguoi} />
        </Sequence>
      ))}
    </>
  );
};

// ===== Máy quay: áp cho CẢ khung (cảnh + người + chữ) như mẫu — chữ dính theo cảnh =====
// phóng chậm theo từng cảnh · rung tay nhẹ · chuyển cảnh: zoom nhoè + tách màu RGB (6 khung mỗi phía)
const CHUYEN = 6;
const trangThaiMay = (g: number, fps: number) => {
  const ds = KB.canh;
  const t = g / fps;
  let k = ds.findIndex((c) => t >= c.luc && t < c.luc + c.dai);
  if (k < 0) k = t < ds[0].luc ? 0 : ds.length - 1;
  const c = ds[k];
  const p = Math.min(1, Math.max(0, (t - c.luc) / c.dai));
  const [z0, z1] = c.zoom ?? [1, 1.06];
  const z = z0 + (z1 - z0) * Easing.inOut(Easing.quad)(p);
  const fVao = g - Math.round(c.luc * fps);
  const fRa = Math.round((c.luc + c.dai) * fps) - g;
  const tVao = k > 0 ? interpolate(fVao, [0, CHUYEN], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) : 0;
  const tRa = k < ds.length - 1 ? interpolate(fRa, [0, CHUYEN], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) }) : 0;
  const tc = Math.max(tVao, tRa);
  const rx = 5 * Math.sin(g * 0.11) + 2.5 * Math.sin(g * 0.29 + 1.3);
  const ry = 4 * Math.sin(g * 0.13 + 0.7) + 2 * Math.sin(g * 0.37);
  const rr = 0.22 * Math.sin(g * 0.07 + 0.4);
  // cú giật zoom khi chữ khối / số tiền / loé đập vào (đỉnh ở khung thứ 5, tắt dần)
  let dap = 0;
  for (const x of KB.chu as any[]) {
    if (!['tieuDe', 'soTien', 'loe', 'logo'].includes(x.kieu)) continue;
    const d = g - Math.round(x.luc * fps) - 5;
    if (d >= -3 && d < 14) dap = Math.max(dap, d < 0 ? (d + 3) / 3 : Math.exp(-d / 4));
  }
  return { z: z * (1 + tc * 0.28 + dap * 0.045), tam: c.tam ?? [0.5, 0.35], rx, ry: ry + tRa * -60 + tVao * 60, rr, nhoe: tc * 18, tach: tc * 22 };
};

const May: React.FC<{ bu?: number; id: string; children: React.ReactNode }> = ({ bu = 0, id, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = trangThaiMay(f + bu, fps);
  const loc = [m.nhoe > 0.3 ? `blur(${m.nhoe.toFixed(1)}px)` : '', m.tach > 0.5 ? `url(#${id})` : ''].filter(Boolean).join(' ');
  return (
    <AbsoluteFill>
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={m.tach} dy={0} result="r2" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feOffset in="b" dx={-m.tach} dy={0} result="b2" />
          <feBlend in="r2" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b2" mode="screen" />
        </filter>
      </svg>
      <AbsoluteFill style={{ transform: `translate(${m.rx}px, ${m.ry}px) rotate(${m.rr}deg) scale(${m.z})`, transformOrigin: `${m.tam[0] * 100}% ${m.tam[1] * 100}%`, filter: loc || undefined }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const LopChu: React.FC<{ lop: 'sau' | 'truoc'; chiMuc?: number }> = ({ lop, chiMuc }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {KB.chu.map((c, i) => {
        const cLop = c.lop ?? (c.kieu === 'tieuDe' || c.kieu === 'logo' ? 'sau' : 'truoc');
        if (chiMuc !== undefined ? i !== chiMuc : cLop !== lop) return null;
        const from = chiMuc !== undefined ? 0 : Math.round(c.luc * fps);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, Math.round((c.het - c.luc) * fps))}>
            <AbsoluteFill><MotChu c={c} /></AbsoluteFill>
          </Sequence>
        );
      })}
    </>
  );
};

export type LopXuat = 'tat-ca' | 'nen' | 'nguoi' | 'chu';
export const Video: React.FC<{ lop?: LopXuat; chiMuc?: number }> = ({ lop = 'tat-ca', chiMuc }) => {
  const { fps } = useVideoConfig();
  if (lop === 'chu') {
    // Xuất 1 lớp chữ riêng (nền trong suốt). Chữ "sau người": kèm luôn phần người đè lên vùng chữ
    // để khi đặt lên đúng chỗ trong HPB Studio vẫn thấy chữ nằm sau lưng người.
    const c = KB.chu[chiMuc ?? 0];
    const sau = (c.lop ?? (c.kieu === 'tieuDe' || c.kieu === 'logo' ? 'sau' : 'truoc')) === 'sau';
    const co = c.co ?? 150;
    const tren = c.kieu === 'logo' ? 0 : Math.max(0, (c.y ?? 250) - co * 0.9);
    const duoi = c.kieu === 'logo' ? 1920 - 820 : Math.max(0, 1920 - ((c.y ?? 250) + co * 1.6));
    return (
      <May bu={Math.round(c.luc * fps)} id="may-chu"><AbsoluteFill>
        <LopChu lop="truoc" chiMuc={chiMuc} />
        {sau && (
          <AbsoluteFill style={{ clipPath: `inset(${tren}px 0 ${duoi}px 0)` }}>
            <Sequence from={-Math.round(c.luc * fps)}><LopCanh nguoi /></Sequence>
          </AbsoluteFill>
        )}
      </AbsoluteFill></May>
    );
  }
  if (lop === 'nguoi') return <May id="may-nguoi"><LopCanh nguoi /></May>;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <May id="may-chinh">
        <LopCanh />
        {lop === 'tat-ca' && (
          <>
            <LopChu lop="sau" />
            <LopCanh nguoi />
            <LopChu lop="truoc" />
          </>
        )}
      </May>
      {lop === 'tat-ca' && (
        <>
          <Img src={staticFile('vien-toi.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
          {KB.giong.map((g, i) => (
            <Sequence key={i} from={Math.round(g.luc * fps)}><Audio src={staticFile(g.file)} volume={g.vol ?? 1} /></Sequence>
          ))}
          {KB.nhac && <Audio src={staticFile(KB.nhac.file)} volume={KB.nhac.vol} />}
          {KB.sfx.map((s, i) => (
            <Sequence key={'s' + i} from={Math.round(s.luc * fps)}><Audio src={staticFile(s.file)} volume={s.vol ?? 0.5} /></Sequence>
          ))}
        </>
      )}
    </AbsoluteFill>
  );
};
