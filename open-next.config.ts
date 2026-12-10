import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Every page depends on the signed-in user, so nothing is cached between requests.
export default defineCloudflareConfig({});
