import React from "react";
import styles from "./Marquee.module.css";
// left
import khaldon from "../../../assets/imgs/homepage/marquee/khaldon.png";
import manba from "../../../assets/imgs/homepage/marquee/manba.png";
import ubaidah from "../../../assets/imgs/homepage/marquee/ubaidah.png";
import wafa from "../../../assets/imgs/homepage/marquee/wafa.png";
import azhari from "../../../assets/imgs/homepage/marquee/azhari.png";
// right
import falah from "../../../assets/imgs/homepage/marquee/falah.png";
import shifa from "../../../assets/imgs/homepage/marquee/shifa.png";
import lampu from "../../../assets/imgs/homepage/marquee/lampu.png";
import muhammadiyah from "../../../assets/imgs/homepage/marquee/muhammadiyah.png";
import pondok from "../../../assets/imgs/homepage/marquee/pondok.png";
// left bottom
import darda from "../../../assets/imgs/homepage/marquee/darda.png";
import furqan from "../../../assets/imgs/homepage/marquee/furqan.png";
import ashabul from "../../../assets/imgs/homepage/marquee/ashabul.png";
import rayan from "../../../assets/imgs/homepage/marquee/rayan.png";
import hidayah from "../../../assets/imgs/homepage/marquee/hidayah.png";
// right bottom
import hubul from "../../../assets/imgs/homepage/marquee/hubul.png";
import huda from "../../../assets/imgs/homepage/marquee/huda.png";
import huram from "../../../assets/imgs/homepage/marquee/huram.png";
import yasmin from "../../../assets/imgs/homepage/marquee/yasmin.png";
import ybi from "../../../assets/imgs/homepage/marquee/ybi.png";


import Marquee from "react-fast-marquee";
import { useTranslation } from "react-i18next";

// Each partner: its logo and its name as written on the logo ("" = the name
// cannot be read from the logo, so the card shows the logo alone).
const TOP = [
  { logo: khaldon, name: "" },
  { logo: manba, name: "MANBA" },
  { logo: ubaidah, name: "Ma'had Abu Ubaidah bin Al-Jarrah" },
  { logo: wafa, name: "Yayasan Al Wafa Berkah Islami" },
  { logo: azhari, name: "Azhari Islamic Boarding School" },
  { logo: falah, name: "Al Falah Center" },
  { logo: muhammadiyah, name: "Pesantren Modern Wiriosoedarmo" },
  { logo: shifa, name: "Al Shifa Charity" },
  { logo: lampu, name: "Yayasan Lampu Iman Indonesia" },
  { logo: pondok, name: "Pondok Pesantren Darusy Syahadah" },
];
const BOTTOM = [
  { logo: darda, name: "Ma'had Abu Darda'" },
  { logo: furqan, name: "Yayasan Al Furqon Ponorogo" },
  { logo: ashabul, name: "Pondok Tahfidz Ashabul Jannah" },
  { logo: rayan, name: "Pondok Pesantren Ar-Royyaan" },
  { logo: hidayah, name: "Majelis Taklim Daarul Hidayah" },
  { logo: hubul, name: "Pondok Pesantren Hubbul Qur'an" },
  { logo: huda, name: "PPTQ Al-Huda Tasikmalaya" },
  { logo: huram, name: "Yayasan Harapan Umat Karawang" },
  { logo: yasmin, name: "Yayasan Yasmin Surakarta" },
  { logo: ybi, name: "Yayasan Bina Insan Al-Huda" },
];

/** A partner's card: every logo in the same box, its name under it. */
const Partner = ({ logo, name }) => (
  <div className={styles.logoWrapper}>
    <span className={styles.logoBox}>
      <img src={logo} alt={name} className={styles.logo} loading="lazy" />
    </span>
    {name && <span className={styles.name}>{name}</span>}
  </div>
);

const MarqueeComponent = () => {
  const { t } = useTranslation("homepage/Marquee");

  return (
    <div className={styles.marqueeContainer}>
      <h2 className={styles.title}>{t("title")}</h2>
      <div className={styles.textcontainer}>
        <p className={styles.text}>{t("description")}</p>
      </div>

      <Marquee direction="right" speed={30} gradient={false} pauseOnHover className={styles.marqueeRow}>
        {TOP.map((p, index) => (
          <Partner key={index} {...p} />
        ))}
      </Marquee>

      <Marquee direction="left" speed={30} gradient={false} pauseOnHover className={styles.marqueeRow}>
        {BOTTOM.map((p, index) => (
          <Partner key={index} {...p} />
        ))}
      </Marquee>
    </div>
  );
};

export default MarqueeComponent;
