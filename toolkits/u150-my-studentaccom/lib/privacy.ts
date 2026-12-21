import { stepsFrom } from './bfs';

/** A door between two rooms, with its custom values (to read "closed off"). */
export interface PrivacyDoor {
  readonly source: number;
  readonly target: number;
  readonly custom: { readonly [key: string]: unknown };
}

/**
 * The privacy test, shared by "Exposed private rooms" (which shows its answer) and
 * "Protect private rooms" (which fixes what it finds). `privacyOf` gives a room's privacy level.
 *
 * - exposed: private rooms a visitor can walk into from a communal room without passing a shared room.
 * - badDoors: the open doors that join a communal room straight to a private room (the cause).
 */
export function privacyTest(
  roomIds: readonly number[],
  doors: readonly PrivacyDoor[],
  privacyOf: (roomId: number) => unknown,
): { communal: number[]; exposed: number[]; badDoors: PrivacyDoor[] } {
  // 1. The communal rooms (such as the Lift lobby) are where the visitor starts.
  const communal = roomIds.filter((id) => privacyOf(id) === 'communal');

  // 2. Walk out from them with the BFS, through communal and private rooms only: it stops at shared rooms.
  const reached = stepsFrom(communal, doors, (id) => privacyOf(id) === 'communal' || privacyOf(id) === 'private');

  // 3. Every private room the walk reached is exposed.
  const exposed = [...reached.keys()].filter((id) => privacyOf(id) === 'private').sort((a, b) => a - b);

  // 4. The cause: open doors with a communal room on one side and a private room on the other.
  const badDoors = doors.filter((door) => {
    const sides = [privacyOf(door.source), privacyOf(door.target)];
    return door.custom.closedOff !== true && sides.includes('communal') && sides.includes('private');
  });
  return { communal, exposed, badDoors };
}
