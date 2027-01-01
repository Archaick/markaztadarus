import { pointsOf } from "../Forms/kartu";
import styles from "./Puasa.module.css";

/** The booklet's words; what it numbers 1) 2) shows as separate points, each with its own gold line. */
export default function BookText({ text, className, ...rest }) {
  const points = pointsOf(text);
  if (!points)
    return (
      <p className={className} {...rest}>
        {text}
      </p>
    );
  return (
    <ul className={`${styles.bookPoints} ${className || ""}`} {...rest}>
      {points.map((p, i) => (
        <li key={i}>{p}</li>
      ))}
    </ul>
  );
}
