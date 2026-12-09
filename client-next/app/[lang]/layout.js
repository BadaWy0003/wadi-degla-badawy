import '../../src/index.css';
import '../../src/App.css';
// Phone-only size/spacing overrides; keep this import last (see the file's header).
import '../../src/mobile.css';
import AppShell from '../../src/components/AppShell';
import RootHtml, { rootMetadata } from '../../src/components/RootHtml';
import { SUPPORTED_LANGS } from '../../src/util/supported-langs';
import { layoutMessages } from '../../src/util/page-texts';

// Root layout for all /<lang>/ pages: renders <html lang dir> for that language.
export const metadata = rootMetadata;

export function generateStaticParams() {
  return SUPPORTED_LANGS.map((lang) => ({ lang }));
}

export default async function LangLayout(props) {
  const params = await props.params;
  const { children } = props;
  return (
    <RootHtml lang={params.lang}>
      <AppShell lang={params.lang} messages={layoutMessages(params.lang)}>
        {children}
      </AppShell>
    </RootHtml>
  );
}
