import path from "node:path";
import type { CollectionConfig } from "payload";
import { canPublishWork, getUserRole, isModeratorOrAdmin } from "../lib/access/roles";

export const Media: CollectionConfig = {
  slug: "media",
  labels: {
    singular: "Медиафайл",
    plural: "Медиафайлы",
  },
  access: {
    read: () => true,
    create: ({ req }) => {
      const role = getUserRole(req.user);
      return Boolean(role && canPublishWork(role));
    },
    update: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    delete: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
  },
  upload: {
    staticDir: path.resolve(process.cwd(), "media"),
    mimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
      "image/gif",
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: false,
      label: "Описание изображения",
    },
  ],
};
