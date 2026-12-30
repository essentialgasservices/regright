import { handleNotesRequest, type NotesEnv } from "./notes-api";

export interface Env extends NotesEnv {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/notes")) {
      return handleNotesRequest(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
