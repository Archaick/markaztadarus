import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import markUrl from "../../assets/certificate/mt-mark.svg";
import { qrWithLogo } from "../Internal/qrWithLogo";
import { verifyLink } from "../Certify/certSchema";
import { SIZE as MOON, drawMoon, loadMoon } from "./Moon";
import { HIJRI_YEAR, STEPS, ayatOf, certificateNo, rangeText } from "./puasa";
import "./certificateFonts.css";
import styles from "./Certificate.module.css";

const W = 1684; // A4 landscape
const H = 1190;
const SHARP = 1.5;
const QR = 170;
const NAVY = "#10203f";
const GOLD = "#a8761a";
const SOFT = "#5f6980";
const LATIN = '"Montserrat", "Inter", sans-serif';
const ARABIC = '"Scheherazade New", "Amiri", serif';
const STEP_NAMES = { tamhid: "Tamhid", tilawah: "Tilawah", tafsir: "Tafsir", tadabbur: "Tadabbur", tazkiyah: "Tazkiyah" };

const loadPicture = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Waits for the two typefaces, but never for long: a slow connection still gets its certificate. */
const fontsReady = (words) =>
  Promise.race([
    Promise.all([
      document.fonts?.load(`800 60px ${LATIN}`, words),
      document.fonts?.load(`600 30px ${LATIN}`, words),
      document.fonts?.load(`700 60px ${ARABIC}`, "شهادة إتمام"),
    ]).catch(() => null),
    new Promise((resolve) => setTimeout(resolve, 6000)),
  ]);

/** One line of words, made smaller until it fits. */
function line(ctx, words, x, y, { size, weight = 600, color = NAVY, family = LATIN, align = "center", max = 1400 }) {
  let px = size;
  const set = () => {
    ctx.font = `${weight} ${px}px ${family}`;
  };
  set();
  while (px > 18 && ctx.measureText(words).width > max) {
    px -= 2;
    set();
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(words, x, y);
  return ctx.measureText(words).width;
}

/** The certificate itself, in Indonesian and Arabic like the centre's own papers. */
function paint(canvas, { uid, name, group, audience, date, mark, qr, ground, sample }) {
  const ctx = canvas.getContext("2d");
  const mid = W / 2;
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  ctx.direction = "ltr";
  ctx.textBaseline = "alphabetic";

  const paper = ctx.createLinearGradient(0, 0, 0, H);
  paper.addColorStop(0, "#fffdf7");
  paper.addColorStop(1, "#fbf3e0");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  // the night, curved like a dome over the paper, with the full moon of a finished month
  const dome = (grow) => {
    ctx.beginPath();
    ctx.ellipse(mid, -200, 1150 + grow, 500 + grow, 0, 0, Math.PI * 2);
  };
  ctx.fillStyle = "#c9973b";
  dome(10);
  ctx.fill();
  ctx.fillStyle = "#fbf3e0";
  dome(7);
  ctx.fill();
  const night = ctx.createLinearGradient(0, 0, 0, 300);
  night.addColorStop(0, "#071126");
  night.addColorStop(1, "#1c3159");
  ctx.fillStyle = night;
  dome(0);
  ctx.fill();
  const moon = document.createElement("canvas");
  moon.width = MOON;
  moon.height = MOON;
  drawMoon(moon, ground, 1);
  ctx.save();
  ctx.shadowColor = "rgba(246, 228, 180, 0.55)";
  ctx.shadowBlur = 60;
  ctx.drawImage(moon, mid - 89, 70, 178, 178);
  ctx.restore();

  ctx.strokeStyle = "rgba(201, 151, 59, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(35, 35, W - 70, H - 70, 10);
  else ctx.rect(35, 35, W - 70, H - 70);
  ctx.stroke();

  ctx.direction = "rtl";
  line(ctx, "شهادة إتمام", mid, 408, { size: 68, weight: 700, color: GOLD, family: ARABIC });
  ctx.direction = "ltr";
  line(ctx, "Sertifikat", mid, 498, { size: 66, weight: 800 });
  line(ctx, "diberikan kepada", mid, 562, { size: 26, color: SOFT });
  line(ctx, name, mid, 660, { size: 80, weight: 800, color: GOLD });
  line(ctx, group, mid, 722, { size: 30 });

  // one sentence with the name of the programme in bold
  const parts = [
    ["yang telah menyelesaikan ", 600],
    ["Tadarus Ayat Puasa", 800],
    [`, ${ayatOf(audience).length} ayat dari`, 600],
  ];
  const widths = parts.map(([words, weight]) => {
    ctx.font = `${weight} 30px ${LATIN}`;
    return ctx.measureText(words).width;
  });
  let x = mid - widths.reduce((a, b) => a + b, 0) / 2;
  parts.forEach(([words, weight], i) => {
    line(ctx, words, x, 800, { size: 30, weight, align: "left" });
    x += widths[i];
  });
  line(ctx, `Surat Al-Baqarah ayat ${rangeText(audience)}, dengan Metode Tadarus 5T`, mid, 847, { size: 30 });
  line(ctx, STEPS.map((s) => STEP_NAMES[s]).join("   ·   "), mid, 912, { size: 26, color: GOLD });

  line(ctx, `Ramadhan ${HIJRI_YEAR} H`, 110, 1068, { size: 24, weight: 800, align: "left" });
  line(ctx, date, 110, 1100, { size: 20, color: SOFT, align: "left" });
  // the QR code opens markaztadarus.com/verify, where the certificate is checked
  const edge = qr ? W - 110 - QR - 22 : W - 110;
  if (qr) ctx.drawImage(qr, W - 110 - QR, 1110 - QR, QR, QR);
  line(ctx, certificateNo(uid, audience), edge, 1068, { size: 24, weight: 800, align: "right" });
  line(ctx, "Nomor sertifikat", edge, 1100, { size: 20, color: SOFT, align: "right" });
  ctx.font = `800 25px ${LATIN}`;
  const words = ctx.measureText("Markaz Tadarus").width;
  const left = mid - (words + 104) / 2;
  if (mark) ctx.drawImage(mark, left, 1032, 88, 77);
  line(ctx, "Markaz Tadarus", left + 104, 1066, { size: 25, weight: 800, color: "#1b3664", align: "left" });
  line(ctx, "Indonesia", left + 104, 1097, { size: 25, weight: 800, color: "#1b3664", align: "left" });

  // the admin's preview: never to be taken for a real one
  if (sample) {
    ctx.save();
    ctx.translate(mid, 690);
    ctx.rotate(-0.38);
    line(ctx, "CONTOH", 0, 90, { size: 270, weight: 800, color: "rgba(178, 58, 46, 0.16)" });
    ctx.restore();
  }
}

/** Shows the certificate; `ref.current.canvas()` gives the finished drawing, to save as it is seen. */
export const Certificate = forwardRef(function Certificate({ uid, name, group, audience, finishedAt, code = "", sample = false, maxWidth = 900 }, ref) {
  const canvas = useRef(null);
  const drawn = useRef(Promise.resolve());
  const date = (finishedAt?.toDate?.() || new Date()).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  useImperativeHandle(ref, () => ({ canvas: () => drawn.current.then(() => canvas.current) }), []);
  useEffect(() => {
    let live = true;
    const el = canvas.current;
    const link = code || sample ? verifyLink(code || "CONTOH") : "";
    drawn.current = Promise.all([fontsReady(`${name} ${group}`), loadPicture(markUrl), link ? qrWithLogo(link).then(loadPicture) : null, loadMoon()]).then(([, mark, qr, ground]) => {
      if (live) paint(el, { uid, name, group, audience, date, mark, qr, ground, sample });
    });
    return () => {
      live = false;
    };
  }, [uid, name, group, audience, date, code, sample]);
  return <canvas ref={canvas} width={W * SHARP} height={H * SHARP} className={styles.paper} style={{ maxWidth }} role="img" aria-label={`Sertifikat Tadarus Ayat Puasa: ${name}, ${group}, ${date}`} />;
});

/** The certificate as a picture, a PDF, or sent from the phone. */
export async function saveCertificate(certificate, name, how) {
  const canvas = await certificate.canvas();
  const file = `Sertifikat Tadarus Ayat Puasa - ${name.replace(/[\\/:*?"<>|]+/g, " ").trim()}`;
  if (how === "pdf") {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 297, 210);
    pdf.save(`${file}.pdf`);
    return;
  }
  const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no picture"))), "image/png"));
  const picture = new File([blob], `${file}.png`, { type: "image/png" });
  if (how === "share" && navigator.canShare?.({ files: [picture] })) {
    await navigator.share({ files: [picture], title: "Tadarus Ayat Puasa" }).catch((err) => {
      if (err?.name !== "AbortError") throw err;
    });
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = picture.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
