import { IceServerDto } from '../dtos/chat-call.dto';
import { IceServersConfig } from '../interfaces/call-webrtc-config.interface';

export class IceServerDtoMapper {
  public static toDtoList(config: IceServersConfig): IceServerDto[] {
    const servers: IceServerDto[] = [];
    const stunUrls = config.stunUrls.map((url) => url.trim()).filter((url) => url.length > 0);

    if (stunUrls.length > 0) {
      servers.push({ urls: stunUrls });
    }

    const turnUrl = config.turnUrl?.trim();
    if (turnUrl) {
      const turnUsername = config.turnUsername?.trim();
      const turnCredential = config.turnCredential?.trim();
      servers.push({
        urls: turnUrl,
        ...(turnUsername ? { username: turnUsername } : {}),
        ...(turnCredential ? { credential: turnCredential } : {}),
      });
    }

    return servers;
  }
}
