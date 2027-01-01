import { TextInput } from "@mantine/core";
import AyahPicker from "./AyahPicker";
import { PictureSlot } from "../Anak/pictures";
import { isPicture } from "../Anak/ayahArt";
import { PDI, RLI, wrapRtl } from "./ayahTools";

const field = { flex: 1, minWidth: 0 };

/**
 * One item or answer: typed, or (Tadarus Anak) a picture in place of the words: an ayah's card,
 * a word's, a translation's, a number, or one from the library. `bare`: the Arabic goes in
 * without the marks that keep it right to left inside a sentence (a field of one word).
 */
export default function ItemField({ value, onChange, surah, kids, bare = false, ayat = true, ...input }) {
  const picture = isPicture(value);
  const clean = (text) => (bare ? text.replaceAll(RLI, "").replaceAll(PDI, "") : text);
  return (
    <>
      {picture ? (
        <div style={{ ...field, display: "flex" }}>
          <PictureSlot compact value={value} onChange={(ref) => onChange(ref || "")} surah={surah} />
        </div>
      ) : (
        <TextInput style={field} value={value} dir="auto" onChange={(e) => onChange(e.currentTarget.value)} {...input} />
      )}
      {kids && !picture && <PictureSlot compact value={null} onChange={(ref) => onChange(ref || "")} surah={surah} />}
      {ayat && <AyahPicker compact give surah={surah} audioOption={false} onPick={(a) => onChange(clean(a.put ?? wrapRtl(a.text)))} />}
    </>
  );
}
