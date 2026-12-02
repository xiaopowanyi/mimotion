function requiredValue(env, name) {
  const value = env[name];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Missing Worker variable or secret: ${name}`);
  }
  return value.trim();
}

async function dispatchWorkflow(controller, env) {
  const repository = requiredValue(env, "GITHUB_REPOSITORY");
  const repositoryParts = repository.split("/");
  if (repositoryParts.length !== 2 || repositoryParts.some((part) => part === "")) {
    throw new Error("GITHUB_REPOSITORY must use the owner/repository format");
  }

  const token = requiredValue(env, "GITHUB_TOKEN");
  const workflowFile = env.GITHUB_WORKFLOW_FILE?.trim() || "run.yml";
  const ref = env.GITHUB_REF?.trim() || "master";
  const [owner, repo] = repositoryParts;
  const endpoint =
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}` +
    `/actions/workflows/${encodeURIComponent(workflowFile)}/dispatches`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "mimotion-cloudflare-scheduler",
      "X-GitHub-Api-Version": "2026-03-10"
    },
    body: JSON.stringify({
      ref,
      inputs: {
        scheduled_at: new Date(controller.scheduledTime).toISOString()
      }
    })
  });

  if (!response.ok) {
    const details = (await response.text()).slice(0, 500);
    throw new Error(`GitHub workflow dispatch failed (${response.status}): ${details}`);
  }

  console.log(
    `Dispatched ${repository}/${workflowFile} on ${ref}; cron=${controller.cron}`
  );
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(dispatchWorkflow(controller, env));
  }
};
