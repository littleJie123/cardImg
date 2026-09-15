import { randomUUID } from 'crypto';

export default class UuidUtil {
  /**
   * 生成一个唯一的UUID
   */
  static generate(): string {
    return randomUUID();
  }
}
