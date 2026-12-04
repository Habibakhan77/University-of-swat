import { useCallback, useEffect, useState } from 'react';
import { useClipboard, useFetchClient, useNotification, Widget } from '@strapi/strapi/admin';
import {
  Badge,
  Box,
  Button,
  Combobox,
  ComboboxOption,
  Divider,
  Field,
  Flex,
  TextInput,
  Typography,
} from '@strapi/design-system';
import { SectionLabel } from './parts';

/** Shapes returned by GET /uswat/faculty-logins (cms/src/bootstrap/faculty-logins.ts). */
type LoginStatus = 'active' | 'invited' | 'inactive';
interface FacultyLogin {
  email: string;
  name: string | null;
  exists: boolean;
  status: LoginStatus | null;
  manageable: boolean;
  registrationToken: string | null;
}
interface FacultyLoginMember {
  documentId: string;
  name: string;
  designation: string | null;
  isPlaceholder: boolean;
  department: string | null;
  login: FacultyLogin | null;
}
interface FacultyLoginsData {
  departments: string[] | null;
  members: FacultyLoginMember[];
}

/** Strapi's own invite page (the same link Settings → Users shows after inviting someone). */
function registrationUrl(token: string) {
  // This widget lives on the admin homepage, so the current path is the admin's base path (/admin).
  const base = window.location.pathname.replace(/\/+$/, '');
  return `${window.location.origin}${base}/auth/register?registrationToken=${encodeURIComponent(token)}`;
}

const STATUS_LABEL: Record<LoginStatus, string> = {
  active: 'Active',
  invited: 'Invite sent, not registered yet',
  inactive: 'Deactivated',
};

function errorMessage(err: unknown, fallback: string) {
  return (err as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message ?? fallback;
}

/** The registration link with a copy button, to send on WhatsApp or by email. */
function InviteLink({ token, who }: { token: string; who: string }) {
  const { copy } = useClipboard();
  const { toggleNotification } = useNotification();
  const url = registrationUrl(token);
  return (
    <Box padding={2} hasRadius background="primary100">
      <Field.Root name={`invite-${who}`} hint="Send this link to the teacher (WhatsApp or email). It works once; they choose their own password.">
        <Field.Label>{`Registration link for ${who}`}</Field.Label>
        <Flex gap={2} alignItems="flex-start">
          <Box flex="1">
            <TextInput readOnly value={url} size="S" onFocus={(e: React.FocusEvent<HTMLInputElement>) => e.currentTarget.select()} />
          </Box>
          <Button
            size="S"
            variant="secondary"
            onClick={async () => {
              const ok = await copy(url);
              toggleNotification(ok ? { type: 'success', message: 'Link copied' } : { type: 'warning', message: 'Select the link and copy it' });
            }}
          >
            Copy link
          </Button>
        </Flex>
        <Field.Hint />
      </Field.Root>
    </Box>
  );
}

/**
 * Department Editor: create (invite), list, deactivate and reactivate Faculty Member logins for the
 * faculty members of their own department(s). The server enforces the department and the role.
 */
export function FacultyLogins({ departmentNames }: { departmentNames: string[] }) {
  const { get, post } = useFetchClient();
  const { toggleNotification } = useNotification();
  const [data, setData] = useState<FacultyLoginsData | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [email, setEmail] = useState('');
  /** Registration links from this session, by email (a fresh invite or a reactivated one). */
  const [fresh, setFresh] = useState<Record<string, string>>({});

  const reload = useCallback(async () => {
    try {
      const res = await get<FacultyLoginsData>('/uswat/faculty-logins');
      setData(res.data);
      setError(false);
    } catch {
      setError(true);
    }
  }, [get]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (error) return <Widget.Error>Could not load your faculty members.</Widget.Error>;
  if (!data) return <Widget.Loading />;

  const withLogin = data.members.filter((m) => m.login);
  const withoutLogin = data.members.filter((m) => !m.login);
  const member = data.members.find((m) => m.documentId === memberId);
  const canInvite = Boolean(member && !member.login && firstname.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

  async function invite() {
    if (!member) return;
    setBusy(true);
    try {
      const res = await post<{ email: string; registrationToken: string | null }>('/uswat/faculty-logins', {
        memberId,
        email: email.trim(),
        firstname: firstname.trim(),
        lastname: lastname.trim(),
      });
      const token = res.data.registrationToken;
      if (token) setFresh((f) => ({ ...f, [res.data.email]: token }));
      toggleNotification({ type: 'success', message: `Login created for ${member.name}. Copy the registration link below.` });
      setMemberId('');
      setFirstname('');
      setLastname('');
      setEmail('');
      await reload();
    } catch (err) {
      toggleNotification({ type: 'danger', message: errorMessage(err, 'Could not create the login.') });
    } finally {
      setBusy(false);
    }
  }

  async function setActive(login: FacultyLogin, active: boolean) {
    setBusy(true);
    try {
      const res = await post<{ email: string; status: LoginStatus | null; registrationToken: string | null }>(
        '/uswat/faculty-logins/status',
        { email: login.email, active },
      );
      const token = res.data.registrationToken;
      setFresh((f) => {
        const next = { ...f };
        if (token) next[login.email] = token;
        else delete next[login.email];
        return next;
      });
      toggleNotification({
        type: 'success',
        message: active
          ? res.data.status === 'invited'
            ? `${login.email} has a new registration link`
            : `${login.email} can sign in again`
          : `${login.email} can no longer sign in`,
      });
      await reload();
    } catch (err) {
      toggleNotification({ type: 'danger', message: errorMessage(err, 'That did not work.') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Flex direction="column" alignItems="stretch" gap={4}>
      <Flex direction="column" alignItems="stretch" gap={2}>
        <SectionLabel>Faculty logins</SectionLabel>
        <Typography variant="pi" textColor="neutral600" tag="p">
          {departmentNames.length
            ? `Teachers of ${departmentNames.join(', ')} can sign in to keep their own profile and publications up to date.`
            : 'No department is assigned to you yet. Ask a Super Admin.'}
        </Typography>
        {withLogin.length ? (
          <Flex tag="ul" direction="column" alignItems="stretch" gap={2}>
            {withLogin.map((m) => {
              const login = m.login as FacultyLogin;
              const token = fresh[login.email] ?? login.registrationToken;
              return (
                <Box tag="li" key={m.documentId} padding={2} hasRadius background="neutral100" borderColor="neutral200">
                  <Flex gap={2} justifyContent="space-between" alignItems="flex-start" wrap="wrap">
                    <Box>
                      <Typography variant="omega" fontWeight="semiBold" tag="p">
                        {m.name}
                      </Typography>
                      <Typography variant="pi" textColor="neutral600" tag="p">
                        {login.email}
                      </Typography>
                      <Box paddingTop={1}>
                        {login.status ? (
                          <Badge active={login.status === 'active'}>{STATUS_LABEL[login.status]}</Badge>
                        ) : (
                          <Badge>No account with this email</Badge>
                        )}
                      </Box>
                    </Box>
                    {login.manageable ? (
                      login.status === 'inactive' ? (
                        <Button size="S" variant="secondary" disabled={busy} onClick={() => setActive(login, true)}>
                          Reactivate
                        </Button>
                      ) : (
                        <Button size="S" variant="danger-light" disabled={busy} onClick={() => setActive(login, false)}>
                          Deactivate
                        </Button>
                      )
                    ) : login.exists ? (
                      <Typography variant="pi" textColor="neutral500">
                        Managed by a Super Admin
                      </Typography>
                    ) : null}
                  </Flex>
                  {token && login.status === 'invited' ? (
                    <Box paddingTop={2}>
                      <InviteLink token={token} who={m.name} />
                    </Box>
                  ) : null}
                </Box>
              );
            })}
          </Flex>
        ) : (
          <Typography variant="pi" textColor="neutral600">
            None of your faculty members has a login yet.
          </Typography>
        )}
      </Flex>

      <Divider />

      <Flex direction="column" alignItems="stretch" gap={2}>
        <SectionLabel>Create a faculty login</SectionLabel>
        <Field.Root name="login-member" hint={withoutLogin.length ? undefined : 'Every faculty member in your department already has a login.'}>
          <Field.Label>Faculty member</Field.Label>
          <Combobox value={memberId} onChange={(v) => setMemberId(v ?? '')} placeholder="Search by name" size="S" disabled={!withoutLogin.length}>
            {withoutLogin.map((m) => (
              <ComboboxOption key={m.documentId} value={m.documentId}>
                {`${m.name}${m.isPlaceholder ? ' (placeholder)' : ''}${m.designation ? ` — ${m.designation}` : ''}`}
              </ComboboxOption>
            ))}
          </Combobox>
          <Field.Hint />
        </Field.Root>
        {member ? (
          <>
            <Flex gap={2}>
              <Box flex="1">
                <Field.Root name="login-firstname" required>
                  <Field.Label>First name</Field.Label>
                  <TextInput size="S" value={firstname} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFirstname(e.target.value)} />
                </Field.Root>
              </Box>
              <Box flex="1">
                <Field.Root name="login-lastname">
                  <Field.Label>Last name</Field.Label>
                  <TextInput size="S" value={lastname} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLastname(e.target.value)} />
                </Field.Root>
              </Box>
            </Flex>
            <Field.Root name="login-email" required hint="Preferably their official @uswat.edu.pk address.">
              <Field.Label>Email</Field.Label>
              <TextInput size="S" type="email" value={email} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} />
              <Field.Hint />
            </Field.Root>
            <Flex justifyContent="flex-end">
              <Button size="S" disabled={!canInvite || busy} onClick={invite}>
                Create login and get link
              </Button>
            </Flex>
          </>
        ) : null}
      </Flex>
    </Flex>
  );
}
