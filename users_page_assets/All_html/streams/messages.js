// users_page_assets/streams/messages.js
import { buildRtdbPath, SCHEMA_PATHS, encryptJsonAesGcm, decryptJsonAesGcm } from "./schema.js";
import { authState } from "./auth.js";

export const messagesService = {
  roomPath(roomId) {
    return buildRtdbPath(SCHEMA_PATHS.messages, roomId, "messages");
  },
  async packMessage(roomId, text) {
    const payload = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: authState.getHandle(),
      text: String(text ?? "").trim().slice(0, 1000),
      createdAt: Date.now()
    };
    const encrypted = await encryptJsonAesGcm(payload, authState.getVaultPassphrase());
    return { path: this.roomPath(roomId), payload, encrypted };
  },
  async unpackMessage(encrypted) {
    return decryptJsonAesGcm(encrypted, authState.getVaultPassphrase());
  }
};
