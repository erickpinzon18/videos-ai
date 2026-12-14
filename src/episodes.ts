// Registro de episodios: tools/new-episode.sh agrega aquí cada episodio nuevo.
import type { EpisodeDef } from "./engine/types";
import demo from "../episodes/demo/episode";
import ep_apendicitis from "../episodes/apendicitis/episode";
import ep_infarto from "../episodes/infarto/episode";

export const EPISODES: EpisodeDef[] = [demo, ep_apendicitis, ep_infarto];
