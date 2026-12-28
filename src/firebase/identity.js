// Firebase's native password provider requires an email-shaped identifier.
// .invalid is reserved, cannot receive mail, and is never a verified identity.
export const USERNAME_DOMAIN = "onsite-7b00d.invalid";
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_]{2,29}$/;
export const isReservedAddress = address => typeof address === "string" && address.toLowerCase().endsWith("@" + USERNAME_DOMAIN);
export function usernameEmail(value) {
  const username = String(value || "").trim().toLowerCase();
  if (!USERNAME_PATTERN.test(username)) throw new Error("Choose a username of 3–30 letters, numbers or underscores, starting with a letter or number.");
  return username + "@" + USERNAME_DOMAIN;
}
export const hasPassword = user => !!user?.providerData?.some(provider => provider.providerId === "password");
export const isUsernameAccount = user => isReservedAddress(user?.email) && USERNAME_PATTERN.test(user.email.split("@")[0]) && hasPassword(user);
export const hasVerifiedEmail = user => !!user?.emailVerified && !!user.email && !isReservedAddress(user.email);
export const permittedAccount = user => hasVerifiedEmail(user) || isUsernameAccount(user);
export function realEmail(value) {
  const email = String(value || "").trim();
  if (!email || isReservedAddress(email)) throw new Error("Enter a real email address. Username accounts do not receive email.");
  return email;
}
export const loginAddress = value => String(value||"").includes("@") ? realEmail(value) : usernameEmail(value);
