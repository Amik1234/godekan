import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { ru } from "@payloadcms/translations/languages/ru";
import { buildConfig } from "payload";
import { Comments } from "./collections/Comments";
import { ContestEntries } from "./collections/ContestEntries";
import { Contests } from "./collections/Contests";
import { ContestVotes } from "./collections/ContestVotes";
import { Duels } from "./collections/Duels";
import { JournalIssues } from "./collections/JournalIssues";
import { Media } from "./collections/Media";
import { Nominations } from "./collections/Nominations";
import { DuelVotes } from "./collections/DuelVotes";
import { Posts } from "./collections/Posts";
import { Reactions } from "./collections/Reactions";
import { Tournaments } from "./collections/Tournaments";
import { Users } from "./collections/Users";
import { Works } from "./collections/Works";
import { migrations } from "./migrations";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  admin: {
    user: Users.slug,
  },
  collections: [
    Users,
    Works,
    Reactions,
    Comments,
    Posts,
    Contests,
    ContestEntries,
    ContestVotes,
    Duels,
    DuelVotes,
    Tournaments,
    JournalIssues,
    Nominations,
    Media,
  ],
  editor: lexicalEditor(),
  i18n: {
    supportedLanguages: { ru },
  },
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || "",
    },
    prodMigrations: migrations,
    push: process.env.PAYLOAD_DB_PUSH !== "false",
  }),
});
