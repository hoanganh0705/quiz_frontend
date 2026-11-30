import { cn } from "@/shared/utils/merge-class-names";
import { createQrMatrix, qrMatrixToSvgPath } from "@/shared/utils/qr-matrix";

import type React from "react";

export interface QrCodeSvgProps extends React.SVGProps<SVGSVGElement> {
  value: string;
  size?: number;
  quietZone?: number;
  className?: string;
}

export function QrCodeSvg({
  value,
  size = 180,
  quietZone = 3,
  className,
  ...rest
}: QrCodeSvgProps) {
  let qrSize = 21;
  let svgPath = "";
  try {
    const { size: matrixSize, modules } = createQrMatrix(value);
    qrSize = matrixSize;
    svgPath = qrMatrixToSvgPath(modules);
  } catch {
    qrSize = 21;
    svgPath = "";
  }

  const totalViewSize = qrSize + quietZone * 2;

  return (
    <svg
      viewBox={`${-quietZone} ${-quietZone} ${totalViewSize} ${totalViewSize}`}
      width={size}
      height={size}
      className={cn("rounded-lg overflow-hidden bg-white shadow-xs", className)}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ${value}`}
      {...rest}
    >
      <rect
        x={-quietZone}
        y={-quietZone}
        width={totalViewSize}
        height={totalViewSize}
        className="fill-white"
      />
      <path d={svgPath} className="fill-zinc-950" />
    </svg>
  );
}
