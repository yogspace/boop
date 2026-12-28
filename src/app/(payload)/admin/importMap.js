import { DecideCell as DecideCell_db81cc0e60f37ebf36ccf2bb0304a994 } from '@/features/words/admin/decide'
import { DecideField as DecideField_db81cc0e60f37ebf36ccf2bb0304a994 } from '@/features/words/admin/decide'
import { RscEntryLexicalCell as RscEntryLexicalCell_44fe37237e0ebf4470c9990d8cb7b07e } from '@payloadcms/richtext-lexical/rsc'
import { RscEntryLexicalField as RscEntryLexicalField_44fe37237e0ebf4470c9990d8cb7b07e } from '@payloadcms/richtext-lexical/rsc'
import { LexicalDiffComponent as LexicalDiffComponent_44fe37237e0ebf4470c9990d8cb7b07e } from '@payloadcms/richtext-lexical/rsc'
import { InlineToolbarFeatureClient as InlineToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { FixedToolbarFeatureClient as FixedToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { BlocksFeatureClient as BlocksFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { AddressBlockPreview as AddressBlockPreview_a8bacab047100d7865c584b2c66e5ed0 } from '@/features/legal/block-previews'
import { ContactFormBlockPreview as ContactFormBlockPreview_a8bacab047100d7865c584b2c66e5ed0 } from '@/features/legal/block-previews'
import { SiteLinkLabel as SiteLinkLabel_a8bacab047100d7865c584b2c66e5ed0 } from '@/features/legal/block-previews'
import { UpdatedLabel as UpdatedLabel_a8bacab047100d7865c584b2c66e5ed0 } from '@/features/legal/block-previews'
import { LinkFeatureClient as LinkFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { OrderedListFeatureClient as OrderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { UnorderedListFeatureClient as UnorderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { BoldFeatureClient as BoldFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { ItalicFeatureClient as ItalicFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { HeadingFeatureClient as HeadingFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { ParagraphFeatureClient as ParagraphFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@payloadcms/richtext-lexical/client'
import { AnalyticsOverview as AnalyticsOverview_7414d13cf9695e31a4471a260453e817 } from '@/features/analytics/admin/overview'
import { AnalyticsVisitors as AnalyticsVisitors_426a8f78f8099a3739e47eeb4a2a20a9 } from '@/features/analytics/admin/visitors'
import { AnalyticsActions as AnalyticsActions_339686cfdabd5c65028e1da921966da6 } from '@/features/analytics/admin/actions'
import { AnalyticsRange as AnalyticsRange_fae2f9e1c7b7189c49aa4d4c0a4b70fc } from '@/features/analytics/admin/range'
import { SendReportButton as SendReportButton_8549c14e0a1d37ba5d4bf1f94aa376ec } from '@/features/analytics/admin/send-report-button'
import { AnalyticsExcludeField as AnalyticsExcludeField_983db061337bb352ce6e0061cb2895ff } from '@/features/analytics/admin/exclude-field'
import { AdminIcon as AdminIcon_03d6de0ffff4dea9e3e178732e6d54d5 } from '@/features/admin/graphics'
import { AdminLogo as AdminLogo_03d6de0ffff4dea9e3e178732e6d54d5 } from '@/features/admin/graphics'
import { SeedsNavLink as SeedsNavLink_993693375adc2e011fb89f9e799d94a6 } from '@/features/admin/seeds/seeds-nav-link'
import { WordInbox as WordInbox_015c493defd0ae7064530ccc5c1f4c0d } from '@/features/words/admin/inbox'
import { SeedsView as SeedsView_688e0f0a0f582b93960b4fd08e706f4c } from '@/features/admin/seeds/seeds-view'
import { CollectionCards as CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'

/** @type import('payload').ImportMap */
export const importMap = {
  "@/features/words/admin/decide#DecideCell": DecideCell_db81cc0e60f37ebf36ccf2bb0304a994,
  "@/features/words/admin/decide#DecideField": DecideField_db81cc0e60f37ebf36ccf2bb0304a994,
  "@payloadcms/richtext-lexical/rsc#RscEntryLexicalCell": RscEntryLexicalCell_44fe37237e0ebf4470c9990d8cb7b07e,
  "@payloadcms/richtext-lexical/rsc#RscEntryLexicalField": RscEntryLexicalField_44fe37237e0ebf4470c9990d8cb7b07e,
  "@payloadcms/richtext-lexical/rsc#LexicalDiffComponent": LexicalDiffComponent_44fe37237e0ebf4470c9990d8cb7b07e,
  "@payloadcms/richtext-lexical/client#InlineToolbarFeatureClient": InlineToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#FixedToolbarFeatureClient": FixedToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#BlocksFeatureClient": BlocksFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@/features/legal/block-previews#AddressBlockPreview": AddressBlockPreview_a8bacab047100d7865c584b2c66e5ed0,
  "@/features/legal/block-previews#ContactFormBlockPreview": ContactFormBlockPreview_a8bacab047100d7865c584b2c66e5ed0,
  "@/features/legal/block-previews#SiteLinkLabel": SiteLinkLabel_a8bacab047100d7865c584b2c66e5ed0,
  "@/features/legal/block-previews#UpdatedLabel": UpdatedLabel_a8bacab047100d7865c584b2c66e5ed0,
  "@payloadcms/richtext-lexical/client#LinkFeatureClient": LinkFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#OrderedListFeatureClient": OrderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#UnorderedListFeatureClient": UnorderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#BoldFeatureClient": BoldFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#ItalicFeatureClient": ItalicFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#HeadingFeatureClient": HeadingFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@payloadcms/richtext-lexical/client#ParagraphFeatureClient": ParagraphFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  "@/features/analytics/admin/overview#AnalyticsOverview": AnalyticsOverview_7414d13cf9695e31a4471a260453e817,
  "@/features/analytics/admin/visitors#AnalyticsVisitors": AnalyticsVisitors_426a8f78f8099a3739e47eeb4a2a20a9,
  "@/features/analytics/admin/actions#AnalyticsActions": AnalyticsActions_339686cfdabd5c65028e1da921966da6,
  "@/features/analytics/admin/range#AnalyticsRange": AnalyticsRange_fae2f9e1c7b7189c49aa4d4c0a4b70fc,
  "@/features/analytics/admin/send-report-button#SendReportButton": SendReportButton_8549c14e0a1d37ba5d4bf1f94aa376ec,
  "@/features/analytics/admin/exclude-field#AnalyticsExcludeField": AnalyticsExcludeField_983db061337bb352ce6e0061cb2895ff,
  "@/features/admin/graphics#AdminIcon": AdminIcon_03d6de0ffff4dea9e3e178732e6d54d5,
  "@/features/admin/graphics#AdminLogo": AdminLogo_03d6de0ffff4dea9e3e178732e6d54d5,
  "@/features/admin/seeds/seeds-nav-link#SeedsNavLink": SeedsNavLink_993693375adc2e011fb89f9e799d94a6,
  "@/features/words/admin/inbox#WordInbox": WordInbox_015c493defd0ae7064530ccc5c1f4c0d,
  "@/features/admin/seeds/seeds-view#SeedsView": SeedsView_688e0f0a0f582b93960b4fd08e706f4c,
  "@payloadcms/next/rsc#CollectionCards": CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1
}
