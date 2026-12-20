import { index, integer, snakeCase, text, uuid, vector } from "drizzle-orm/pg-core";
import { content } from "./content";
import { id, timestamps } from "../utils";


export const chunks = snakeCase.table(
  "chunks",
  {
    id,
    contentId: uuid()
      .notNull()
      .references(() => content.id, { onDelete: "cascade" }),
    startPosition: integer(),
    embedding: vector({ dimensions: 768 }),
    text: text().notNull(),
    ...timestamps
  },
  (table) => [index("chunks_content_id_idx").on(table.contentId)],
);
