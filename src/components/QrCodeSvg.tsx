import React, { useMemo, useState } from 'react';
import { SecurityProtocol } from '../types/tablepass';
import { generateQrMatrix, isCenterQuietArea } from '../utils/qrEngine';

interface QrCodeSvgProps {
  ssid: string;
  password: string;
  security: SecurityProtocol;
  hidden: boolean;
  embedCenterLogo: boolean;
  qrColor: string;
  logoUrl?: string;
  className?: string;
  quietZoneBg?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  ssid,
  password,
  security,
  hidden,
  embedCenterLogo,
  qrColor,
  logoUrl,
  className = 'w-44 h-44',
  quietZoneBg = '#fafaf7',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const matrix = useMemo(
    () =>
      generateQrMatrix({
        ssid,
        password,
        security,
        hidden,
        embedCenterLogo,
      }),
    [ssid, password, security, hidden, embedCenterLogo]
  );

  const viewSize = 160;
  const quietPad = 10;
  const cellSize = (viewSize - quietPad * 2) / matrix.size;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${viewSize} ${viewSize}`}
        className="w-full h-full"
        role="img"
        aria-label={`Wi-Fi QR code for ${ssid || 'Guest Network'}`}
      >
        <rect x="0" y="0" width={viewSize} height={viewSize} rx="8" fill={quietZoneBg} />
        <g fill={qrColor}>
          {matrix.modules.map((row, rIdx) =>
            row.map((active, cIdx) => {
              if (!active) return null;
              if (isCenterQuietArea(rIdx, cIdx, matrix.size, embedCenterLogo)) return null;
              const x = quietPad + cIdx * cellSize;
              const y = quietPad + rIdx * cellSize;
              return (
                <rect
                  key={`${rIdx}-${cIdx}`}
                  x={x}
                  y={y}
                  width={cellSize + 0.12}
                  height={cellSize + 0.12}
                  rx={cellSize * 0.18}
                />
              );
            })
          )}
        </g>
      </svg>

      {embedCenterLogo && (
        <div
          className="absolute inset-0 m-auto w-[22%] h-[22%] rounded-lg bg-white border border-[#e5e2dc] shadow-xs flex items-center justify-center p-1 overflow-hidden"
          aria-hidden="true"
        >
          {logoUrl && !imgFailed ? (
            <img
              src={logoUrl}
              alt="Venue emblem"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain rounded-sm"
            />
          ) : (
            <div
              className="w-full h-full rounded-sm flex items-center justify-center"
              style={{ backgroundColor: qrColor }}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#c8f2d7]" fill="currentColor">
                <path d="M12 4L4 19h16L12 4z" />
              </svg>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
