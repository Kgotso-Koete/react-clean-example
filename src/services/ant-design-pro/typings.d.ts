// The API's types, under the names the app uses (API.CurrentUser and so on).
//
// Upstream's generator (`npm run openapi`, Umi's OpenAPI plugin) wrote this
// file until plan 2's Step 3. Since then the types themselves are generated
// by openapi-typescript into schema.generated.d.ts (`make api-types`,
// Decisions 7 and 20; never edited by hand), and this hand-written file only
// gives each one its old name, so the files that use them don't change.
//
// One difference: the generated NoticeIconItemType is a plain string, where
// upstream's generator wrote 'notification' | 'message' | 'event'. The schema
// lists those three values, but also gives the string an empty "properties",
// and openapi-typescript then writes `string`. Nothing in the app reads it.

declare namespace API {
  type Schemas = import('./schema.generated').components['schemas'];

  type CurrentUser = Schemas['CurrentUser'];
  type LoginResult = Schemas['LoginResult'];
  type PageParams = Schemas['PageParams'];
  type RuleListItem = Schemas['RuleListItem'];
  type RuleList = Schemas['RuleList'];
  type FakeCaptcha = Schemas['FakeCaptcha'];
  type LoginParams = Schemas['LoginParams'];
  type ErrorResponse = Schemas['ErrorResponse'];
  type NoticeIconList = Schemas['NoticeIconList'];
  type NoticeIconItemType = Schemas['NoticeIconItemType'];
  type NoticeIconItem = Schemas['NoticeIconItem'];
}
