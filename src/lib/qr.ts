import QRCode from "qrcode";

export async function generateQrSvg(data: string, darkColor = "#0f172a"): Promise<string> {
  return QRCode.toString(data, {
    type: "svg",
    margin: 2,
    width: 320,
    errorCorrectionLevel: "M",
    color: {
      dark: darkColor,
      light: "#ffffff",
    },
  });
}

export async function generateQrDataUrl(data: string, darkColor = "#0f172a"): Promise<string> {
  return QRCode.toDataURL(data, {
    type: "image/png",
    margin: 2,
    width: 512,
    errorCorrectionLevel: "M",
    color: {
      dark: darkColor,
      light: "#ffffff",
    },
  });
}
