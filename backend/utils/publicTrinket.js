import { wishesUnlocked } from '../config/unlock.js';

/**
 * The only way a message leaves the public API.
 * Fields are copied one by one, so anything not named here can never leak.
 */
export function toPublicTrinket(message) {
  const trinket = {
    _id: message._id,
    type: message.type,
    position: { x: message.position.x, y: message.position.y, z: message.position.z },
    color: message.color,
    createdAt: message.createdAt,
  };

  if (message.type === 'wish' && wishesUnlocked()) {
    trinket.senderName = message.senderName;
    trinket.content = message.content;
  }

  return trinket;
}
