import * as migration_20261206_011755 from './20261206_011755';
import * as migration_20261206_013743 from './20261206_013743';

export const migrations = [
  {
    up: migration_20261206_011755.up,
    down: migration_20261206_011755.down,
    name: '20261206_011755',
  },
  {
    up: migration_20261206_013743.up,
    down: migration_20261206_013743.down,
    name: '20261206_013743'
  },
];
