export interface TechDefinition {
  label: string;
  aliases: string[];
  simpleIconSlug?: string;
  fallbackIcon?: "database" | "cpu" | "sparkles" | "shield" | "terminal" | "code";
}

const def = (
  label: string,
  aliases: string[],
  simpleIconSlug?: string,
  fallbackIcon?: TechDefinition["fallbackIcon"]
): TechDefinition => ({ label, aliases, simpleIconSlug, fallbackIcon });

export const TECH_STACK_CATALOG: TechDefinition[] = [
  def("Next.js", ["nextjs", "next", "next.js"], "nextdotjs"),
  def("React", ["reactjs", "react.js"], "react"),
  def("TypeScript", ["ts"], "typescript"),
  def("JavaScript", ["js", "ecmascript"], "javascript"),
  def("Tailwind CSS", ["tailwind", "tailwindcss"], "tailwindcss"),
  def("HTML", ["html5"], "html5"),
  def("CSS", ["css3"], "css"),
  def("Vue.js", ["vue", "vuejs"], "vuedotjs"),
  def("Nuxt", ["nuxtjs"], "nuxt"),
  def("Angular", ["angularjs"], "angular"),
  def("Svelte", [], "svelte"),
  def("Astro", [], "astro"),
  def("Vite", [], "vite"),
  def("Three.js", ["threejs", "three"], "threedotjs"),
  def("WordPress", ["wp"], "wordpress"),
  def("shadcn/ui", ["shadcn"], "shadcnui"),
  def("Node.js", ["nodejs", "node"], "nodedotjs"),
  def("Express", ["expressjs"], "express"),
  def("NestJS", ["nestjs"], "nestjs"),
  def("Python", ["py"], "python"),
  def("FastAPI", [], "fastapi"),
  def("Django", [], "django"),
  def("Flask", [], "flask"),
  def("PHP", [], "php"),
  def("Laravel", [], "laravel"),
  def("Java", [], "openjdk"),
  def("Spring Boot", ["springboot", "spring"], "springboot"),
  def("C", [], "c"),
  def("C++", ["cpp", "cplusplus"], "cplusplus"),
  def("C#", ["csharp", "c-sharp"], "dotnet"),
  def(".NET", ["dotnet", "asp.net", "aspnet"], "dotnet"),
  def("Go", ["golang"], "go"),
  def("Rust", [], "rust"),
  def("Ruby", [], "ruby"),
  def("Ballerina", [], "ballerina"),
  def("GraphQL", [], "graphql"),
  def("React Native", ["reactnative"], "react"),
  def("Expo", [], "expo"),
  def("Flutter", [], "flutter"),
  def("Dart", [], "dart"),
  def("Kotlin", [], "kotlin"),
  def("Swift", [], "swift"),
  def("Android", [], "android"),
  def("Electron", [], "electron"),
  def("Tauri", [], "tauri"),
  def("SQL", ["postgres sql", "mysql", "sqlite"], undefined, "database"),
  def("PostgreSQL", ["postgres", "postgresql"], "postgresql"),
  def("MySQL", ["mysql"], "mysql"),
  def("SQLite", ["sqlite"], "sqlite"),
  def("MongoDB", ["mongo"], "mongodb"),
  def("Redis", [], "redis"),
  def("Supabase", [], "supabase"),
  def("Firebase", [], "firebase"),
  def("Prisma", [], "prisma"),
  def("Drizzle", ["drizzle orm"], "drizzle"),
  def("Turso", [], "turso"),
  def("Neon", ["neondatabase"], "neon"),
  def("PyTorch", ["pytorch"], "pytorch"),
  def("TensorFlow", ["tensorflow"], "tensorflow"),
  def("scikit-learn", ["sklearn", "scikit learn"], "scikitlearn"),
  def("OpenCV", ["opencv"], "opencv"),
  def("Pandas", [], "pandas"),
  def("NumPy", ["numpy"], "numpy"),
  def("Hugging Face", ["huggingface"], "huggingface"),
  def("LangChain", ["langchain"], "langchain"),
  def("Gemini", ["google gemini"], "googlegemini"),
  def("OpenAI", [], "openai"),
  def("Ollama", [], "ollama"),
  def("Docker", [], "docker"),
  def("Kubernetes", ["k8s"], "kubernetes"),
  def("Linux", [], "linux"),
  def("Cloudflare", [], "cloudflare"),
  def("Vercel", [], "vercel"),
  def("AWS", ["amazon web services", "aws"], "amazonaws"),
  def("Google Cloud", ["gcp", "googlecloud"], "googlecloud"),
  def("GitHub Actions", ["github-actions", "github actions"], "githubactions"),
  def("Nginx", ["nginx"], "nginx"),
  def("n8n", [], "n8n"),
  def("Arduino", [], "arduino"),
  def("Raspberry Pi", ["raspberrypi", "rpi"], "raspberrypi"),
  def("ESP32", ["espressif"], "espressif"),
  def("ROS", ["robot operating system"], "ros"),
  def("Unity", [], "unity"),
  def("Figma", [], "figma"),
  def("Solidity", [], "solidity"),
  def("Kali Linux", ["kali"], "kalilinux"),
  def("Bash", ["shell", "bash"], "gnubash", "terminal"),
  def("PowerShell", ["powershell"], "powershell", "terminal"),
  def("Git", [], "git"),
  def("GitHub", [], "github"),
  def("GitLab", [], "gitlab"),
  def("Docker Compose", ["docker compose", "compose"], "docker"),
  def("Terraform", [], "terraform"),
  def("Ansible", [], "ansible"),
  def("Jenkins", [], "jenkins"),
  def("Kafka", ["apache kafka"], "apachekafka"),
  def("RabbitMQ", ["rabbitmq"], "rabbitmq"),
  def("Elasticsearch", [], "elasticsearch"),
  def("DynamoDB", [], "amazondynamodb"),
  def("Heroku", [], "heroku"),
  def("Netlify", [], "netlify"),
  def("DigitalOcean", [], "digitalocean"),
  def("Cloudinary", [], "cloudinary"),
];

function normalizedKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeTechTag(raw: string): string {
  const trimmed = raw.trim().replace(/,$/, "").slice(0, 32);
  if (!trimmed) return "";

  const key = normalizedKey(trimmed);
  const match = TECH_STACK_CATALOG.find(
    (item) =>
      normalizedKey(item.label) === key ||
      item.aliases.some((alias) => normalizedKey(alias) === key)
  );
  return match?.label ?? trimmed;
}

export function getTechMeta(tag: string): TechDefinition | null {
  const key = normalizedKey(tag);
  return (
    TECH_STACK_CATALOG.find(
      (item) =>
        normalizedKey(item.label) === key ||
        item.aliases.some((alias) => normalizedKey(alias) === key)
    ) ?? null
  );
}

export function searchTechCatalog(
  query: string,
  exclude: string[] = [],
  limit = 8
): TechDefinition[] {
  const needle = normalizedKey(query);
  const excluded = new Set(exclude.map(normalizedKey));

  return TECH_STACK_CATALOG.filter((item) => {
    if (excluded.has(normalizedKey(item.label))) return false;
    if (!needle) return true;
    const searchable = [item.label, ...item.aliases].map(normalizedKey);
    return searchable.some((value) => value.includes(needle));
  })
    .sort((a, b) => {
      if (!needle) return a.label.localeCompare(b.label);
      const aStarts = normalizedKey(a.label).startsWith(needle);
      const bStarts = normalizedKey(b.label).startsWith(needle);
      if (aStarts !== bStarts) return aStarts ? -1 : 1;
      return a.label.localeCompare(b.label);
    })
    .slice(0, Math.max(1, limit));
}
