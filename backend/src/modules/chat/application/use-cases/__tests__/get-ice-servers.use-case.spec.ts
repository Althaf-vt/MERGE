import { GetIceServersUseCase } from '../get-ice-servers.use-case';

describe('GetIceServersUseCase', () => {
  it('filters blank STUN/TURN entries and maps configured STUN and TURN servers', () => {
    const useCase = new GetIceServersUseCase({
      stunUrls: [' stun:stun.l.google.com:19302 ', '   '],
      turnUrl: ' turn:turn.merge.app:3478 ',
      turnUsername: ' merge-user ',
      turnCredential: ' secret ',
    });

    expect(useCase.execute()).toEqual([
      { urls: ['stun:stun.l.google.com:19302'] },
      { urls: 'turn:turn.merge.app:3478', username: 'merge-user', credential: 'secret' },
    ]);
  });

  it('omits TURN server when turnUrl is blank', () => {
    const useCase = new GetIceServersUseCase({
      stunUrls: ['stun:stun.l.google.com:19302'],
      turnUrl: '   ',
    });

    expect(useCase.execute()).toEqual([{ urls: ['stun:stun.l.google.com:19302'] }]);
  });
});
