import path from "node:path";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const root = import.meta.dirname;

// Arah import yang boleh. Package yang tidak tercantum berarti dilarang.
const BOLEH_IMPOR = {
  frontend: ["backend-data", "backend-agent", "shared"],
  "backend-agent": ["backend-data", "shared"],
  "backend-data": ["shared"],
  shared: [],
};

/** Nama folder package tempat sebuah path absolut berada, atau null. */
function packageDariPath(lokasi) {
  const [folder] = path.relative(root, lokasi).split(path.sep);
  return Object.hasOwn(BOLEH_IMPOR, folder) ? folder : null;
}

/** Package tujuan sebuah import: lewat nama package, path relatif, atau alias "@/". */
function packageTujuan(sumber, file) {
  const cocok = /^@juru-tagih\/([^/]+)/.exec(sumber);
  if (cocok) return cocok[1];
  if (sumber.startsWith(".")) {
    return packageDariPath(path.resolve(path.dirname(file), sumber));
  }
  if (sumber.startsWith("@/")) {
    return packageDariPath(path.resolve(root, "frontend", sumber.slice(2)));
  }
  return null;
}

const batasImpor = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      arah: "{{asal}} tidak boleh mengimpor {{tujuan}}. Lihat aturan import di CLAUDE.md.",
      relatif:
        "Impor {{tujuan}} lewat nama package @juru-tagih/{{tujuan}}, bukan path relatif.",
      client:
        'Komponen client ("use client") tidak boleh mengimpor {{tujuan}}. Panggil lewat /api.',
    },
  },
  create(context) {
    const file = context.filename;
    const asal = packageDariPath(file);
    if (!asal) return {};

    const adalahClient = context.sourceCode.ast.body.some(
      (node) =>
        node.type === "ExpressionStatement" && node.directive === "use client",
    );

    function periksa(node) {
      if (node?.type !== "Literal" || typeof node.value !== "string") return;
      const tujuan = packageTujuan(node.value, file);
      if (!tujuan || tujuan === asal) return;

      const data = { asal, tujuan };
      if (!BOLEH_IMPOR[asal].includes(tujuan)) {
        context.report({ node, messageId: "arah", data });
      } else if (adalahClient && tujuan.startsWith("backend-")) {
        context.report({ node, messageId: "client", data });
      } else if (!node.value.startsWith("@juru-tagih/")) {
        context.report({ node, messageId: "relatif", data });
      }
    }

    return {
      ImportDeclaration: (node) => periksa(node.source),
      ExportNamedDeclaration: (node) => periksa(node.source),
      ExportAllDeclaration: (node) => periksa(node.source),
      ImportExpression: (node) => periksa(node.source),
      TSImportType: (node) => periksa(node.source ?? node.argument?.literal),
      "CallExpression[callee.name='require']": (node) =>
        periksa(node.arguments[0]),
    };
  },
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: "frontend" } } },
  {
    files: ["**/*.{ts,tsx,mts,js,jsx,mjs}"],
    plugins: { "juru-tagih": { rules: { "batas-impor": batasImpor } } },
    rules: { "juru-tagih/batas-impor": "error" },
  },
  globalIgnores([
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "**/next-env.d.ts",
  ]),
]);
