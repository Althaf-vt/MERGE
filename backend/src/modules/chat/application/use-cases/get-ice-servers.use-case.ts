import { Inject, Injectable } from '@nestjs/common';
import { IceServerDto } from '../dtos/chat-call.dto';
import { CALL_ICE_SERVERS_CONFIG, IceServersConfig } from '../interfaces/call-webrtc-config.interface';
import { IGetIceServersUseCase } from '../interfaces/chat-call.use-cases.interface';
import { IceServerDtoMapper } from '../mappers/ice-server-dto.mapper';

@Injectable()
export class GetIceServersUseCase implements IGetIceServersUseCase {
  constructor(@Inject(CALL_ICE_SERVERS_CONFIG) private readonly _config: IceServersConfig) {}

  execute(): IceServerDto[] {
    return IceServerDtoMapper.toDtoList(this._config);
  }
}
