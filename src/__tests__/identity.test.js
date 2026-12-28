import {usernameEmail,loginAddress,realEmail,isUsernameAccount,permittedAccount,hasVerifiedEmail} from "../firebase/identity";
test("usernames are normalized to a reserved identifier, not real email",()=>{
  expect(usernameEmail(" Builder_01 ")).toBe("builder_01@onsite-7b00d.invalid");
  expect(loginAddress("Builder_01")).toBe(usernameEmail("builder_01"));
  expect(()=>usernameEmail("a@b.com")).toThrow();
  expect(()=>usernameEmail("a")).toThrow();
  expect(()=>realEmail("builder_01@onsite-7b00d.invalid")).toThrow();
  expect(loginAddress("real@example.com")).toBe("real@example.com");
});
test("only username-password identities or verified real email accounts have access",()=>{
  const alias={email:usernameEmail("builder"),emailVerified:false,providerData:[{providerId:"password"}]};
  expect(isUsernameAccount(alias)).toBe(true);
  expect(permittedAccount(alias)).toBe(true);
  expect(hasVerifiedEmail(alias)).toBe(false);
  expect(permittedAccount({...alias,providerData:[]})).toBe(false);
  expect(permittedAccount({...alias,email:"real@example.com"})).toBe(false);
  expect(permittedAccount({...alias,email:"real@example.com",emailVerified:true})).toBe(true);
});
