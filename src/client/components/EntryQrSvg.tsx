import { useMemo } from 'react';
import QRCode from 'qrcode';

export function EntryQrSvg({
  value,
  size = 160,
  label,
}: {
  value: string;
  size?: number;
  label: string;
}) {
  const matrix = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const cells: Array<{ x: number; y: number }> = [];
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.modules.get(row, col)) {
          cells.push({ x: col, y: row });
        }
      }
    }
    return { count, cells };
  }, [value]);

  const quietZone = 2;
  const viewSize = matrix.count + quietZone * 2;

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      className="bg-white rounded-lg border border-slate-200 shrink-0"
      shapeRendering="crispEdges"
    >
      <rect x={0} y={0} width={viewSize} height={viewSize} fill="#ffffff" />
      {matrix.cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + quietZone}
          y={cell.y + quietZone}
          width={1}
          height={1}
          fill="#0f172a"
        />
      ))}
    </svg>
  );
}
