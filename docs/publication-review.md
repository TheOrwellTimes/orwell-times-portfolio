# Publication Review

This repository was assembled in a new directory with a fresh Git history. No
history, branches, credentials or runtime stores were copied from the full app.

Before publishing or adding more files:

- Run `npm test` and `npm run audit:public`.
- Review the exact staged file list and the content of any new assets.
- Keep the commit author email set to a public noreply identity.
- Inspect screenshots visually; a text scan cannot detect all image content.
- Keep examples synthetic. Do not paste a production API response or a local
  path into tests, screenshots, documentation or CI logs.
- Do not add private repository URLs, user contact details or machine-specific
  configuration. Production and portfolio visibility are independent.

The automated review rejects likely tokens, private keys, personal machine paths,
unexpected email addresses, phone-like contact details and forbidden file types.
It checks PNG metadata chunks for unexpected embedded text. This reduces risk;
it is not a guarantee that a scanner can detect every form of sensitive data.

The website comparisons show the public interface, without account or user
data. The planning dashboard screenshots show synthetic QA figures.
The intentionally public product link and project GitHub
handle are not personal contact details. The full application stays private.
The static demo does not save or transmit input. A hosting provider may still
process ordinary access logs under its own policies.
