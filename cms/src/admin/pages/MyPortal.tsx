import { Layouts, Page } from '@strapi/strapi/admin';
import { EmptyStateLayout } from '@strapi/design-system';
import { useDashboard, type FacultyData } from '../widgets/api';
import { MyPortal } from '../widgets/MyPortal';

/** "My portal" in the left menu (Faculty Members): the same view as their dashboard on Home. */
export default function MyPortalPage() {
  const { data, error } = useDashboard();
  if (error) return <Page.Error />;
  if (!data) return <Page.Loading />;
  return (
    <Page.Main>
      <Page.Title>My portal</Page.Title>
      <Layouts.Header title="My portal" subtitle="Your profile and publications on the University of Swat website" />
      <Layouts.Content>
        {data.role === 'faculty' ? (
          <MyPortal data={data as FacultyData} />
        ) : (
          <EmptyStateLayout content="My portal is for Faculty Members. Your dashboard is on the Home page." />
        )}
      </Layouts.Content>
    </Page.Main>
  );
}
