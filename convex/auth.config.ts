const issuer = process.env.CLERK_FRONTEND_API_URL;

export default {
  providers: issuer ? [{ domain: issuer, applicationID: "convex" }] : [],
};
