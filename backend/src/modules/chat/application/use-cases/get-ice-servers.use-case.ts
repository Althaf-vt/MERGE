import { Inject, Injectable } from '@nestjs/common';
import { IceServerDto } from '../dtos/chat-call.dto';
import {
  CALL_WEBRTC_CONFIG,
  CallWebRtcConfig,
  IGetIceServersUseCase,
} from '../interfaces/chat-call.use-cases.interface';

@Injectable()
export class GetIceServersUseCase implements IGetIceServersUseCase {
  constructor(@Inject(CALL_WEBRTC_CONFIG) private readonly _config: CallWebRtcConfig) {}

  execute(): IceServerDto[] {
    const servers: IceServerDto[] = [];

    if (this._config.stunUrls.length > 0) {
      servers.push({ urls: [...this._config.stunUrls] });
    }

    if (this._config.turnUrl) {
      servers.push({
        urls: this._config.turnUrl,
        ...(this._config.turnUsername ? { username: this._config.turnUsername } : {}),
        ...(this._config.turnCredential ? { credential: this._config.turnCredential } : {}),
      });
    }

    return servers;
  }
}
