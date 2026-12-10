import * as migration_20261206_011755 from './20261206_011755';
import * as migration_20261206_013743 from './20261206_013743';
import * as migration_20261206_015644 from './20261206_015644';
import * as migration_20261206_164105 from './20261206_164105';
import * as migration_20261210_194839 from './20261210_194839';

export const migrations = [
  {
    up: migration_20261206_011755.up,
    down: migration_20261206_011755.down,
    name: '20261206_011755',
  },
  {
    up: migration_20261206_013743.up,
    down: migration_20261206_013743.down,
    name: '20261206_013743',
  },
  {
    up: migration_20261206_015644.up,
    down: migration_20261206_015644.down,
    name: '20261206_015644',
  },
  {
    up: migration_20261206_164105.up,
    down: migration_20261206_164105.down,
    name: '20261206_164105',
  },
  {
    up: migration_20261210_194839.up,
    down: migration_20261210_194839.down,
    name: '20261210_194839'
  },
];
