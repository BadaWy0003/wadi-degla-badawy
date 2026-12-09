import { t, buildAlternates, buildSocial } from '../../../src/util/meta';
import Projects from '../../../src/components/Projects/Projects';
import { getProjects, projectCard } from '../../../src/util/projects-data';
import { withTexts } from '../../../src/util/page-texts';

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'projects.pageTitle', 'Projects | Wadi Degla');
  const description = t(lang, 'projects.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/projects', lang),
    ...buildSocial({ title, description, path: '/projects', lang }),
  };
}

// Projects from the admin panel, read at build time. The cards only need what projectCard()
// keeps (the photos and descriptions stay on the project pages).
async function ProjectsPage(props) {
  const params = await props.params;
  const projects = (await getProjects(params.lang)).map(projectCard);
  return <Projects projects={projects} />;
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(ProjectsPage, 'projects');
