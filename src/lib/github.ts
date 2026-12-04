export interface GithubRepo {
  name: string;
  description: string;
  url: string;
  pushedAt: string;
}

/** Public repos for @codebysophy. A failed request leaves the now section on now.md alone. */
export async function loadGithubActivity(): Promise<GithubRepo[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(
      "https://api.github.com/users/codebysophy/repos?sort=pushed&per_page=8&type=owner",
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "codebysophy-website",
        },
        signal: controller.signal,
      },
    );
    if (!response.ok) return [];
    const repos = (await response.json()) as Array<{
      name: string;
      description: string | null;
      html_url: string;
      pushed_at: string;
      fork: boolean;
      private?: boolean;
    }>;
    if (!Array.isArray(repos)) return [];
    return repos
      .filter((repo) => !repo.fork && !repo.private && !/bibliamigo/i.test(repo.name))
      .slice(0, 4)
      .map((repo) => ({
        name: repo.name,
        description: repo.description || "",
        url: repo.html_url,
        pushedAt: repo.pushed_at,
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
