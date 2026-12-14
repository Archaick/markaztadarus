import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import EarthLoader from "../Common/EarthLoader";
import styles from "../Redirects/Redirects.module.css";

/**
 * The opening of a form link: the same page as a short link's redirect (the
 * Earth at night turning from Makkah to the Tadarus provinces), with the
 * form's title once it is known, then the form itself. A tap skips it.
 */
export default function FormIntro({ title, rtl, onSkip }) {
  const { t } = useTranslation("common/Redirect");
  return (
    <EarthLoader title={t("wait.title")} text={t("wait.to.form")} pill={title} rtl={rtl}>
      {title && (
        <button type="button" onClick={onSkip}>
          {t("wait.manual")} <IconArrowRight size={15} className={styles.flip} />
        </button>
      )}
    </EarthLoader>
  );
}
