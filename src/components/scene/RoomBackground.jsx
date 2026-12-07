import { publicUrl } from "../../lib/publicUrl.js";
import { SceneLayer } from "./SceneLayer.jsx";

export function RoomBackground({ className }) {
  return <SceneLayer className={className} src={publicUrl("/bg.webp")} />;
}
