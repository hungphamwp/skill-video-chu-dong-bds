import React from 'react';
import { Composition } from 'remotion';
import { Video } from './Video';
import kb from './kich-ban.json';

const FPS = 30;
export const Root: React.FC = () => (
  <>
    <Composition id="Video" component={Video} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(kb.dai * FPS)} defaultProps={{ lop: 'tat-ca' as const }} />
    <Composition
      id="LopChu"
      component={Video}
      width={1080} height={1920} fps={FPS} durationInFrames={60}
      defaultProps={{ lop: 'chu' as const, chiMuc: 0 }}
      calculateMetadata={({ props }) => {
        const c = (kb.chu as any[])[(props.chiMuc as number) ?? 0];
        return { durationInFrames: Math.max(1, Math.round((c.het - c.luc) * FPS)) };
      }}
    />
    <Composition id="LopNguoi" component={Video} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(kb.dai * FPS)} defaultProps={{ lop: 'nguoi' as const }} />
  </>
);

