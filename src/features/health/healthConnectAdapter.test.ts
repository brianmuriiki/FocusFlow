import { buildExternalRecordKey } from './healthConnectAdapter';

describe('health connect adapter', () => {
  it('builds stable deduplication keys independent of source casing or whitespace', () => {
    expect(buildExternalRecordKey(' HealthConnect ', 'abc-123')).toBe('healthconnect:abc-123');
    expect(buildExternalRecordKey('healthconnect', 'abc-123')).toBe(
      buildExternalRecordKey('HEALTHCONNECT', ' abc-123 ')
    );
  });
});
