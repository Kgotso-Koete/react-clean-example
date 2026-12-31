// My invitations (plan 6, Step 5): each organization that has invited me,
// what it is, the role offered, who invited me and when it expires
// (WORG.D2.US.J3.A1), with Accept (WORG.D2.US.J3.A2) and Decline (A3). An
// invitation that expired meanwhile is refused (410), and the screen says so.
// The page is handed what it can do (InvitationsRoute).
import { useIntl } from '@shared/i18n';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Space, Table } from 'antd';
import { useState } from 'react';
import type { Invitation } from '../use-cases/OrganizationsGateway';
import { Refused } from '../use-cases/Refused';

type Props = {
  load: () => Promise<Invitation[]>;
  accept: (invitation: Invitation) => Promise<void>;
  decline: (invitation: Invitation) => Promise<void>;
};

export default function InvitationsPage({ load, accept, decline }: Props) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const queryClient = useQueryClient();
  const [problem, setProblem] = useState<string>();
  const { data, isFetching } = useQuery({
    queryKey: ['organizations', 'invitations'],
    queryFn: load,
  });

  // Accepting or declining; either way my invitations and organizations are
  // asked for again.
  const answer = (action: () => Promise<void>) => async () => {
    setProblem(undefined);
    try {
      await action();
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      setProblem(
        intl.messages[error.message] ? t(error.message) : error.message,
      );
    }
    queryClient.invalidateQueries({ queryKey: ['organizations'] });
  };

  return (
    <Card title={t('organizations.invitations.title')}>
      {problem && (
        <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
      )}
      <Table<Invitation>
        rowKey="membershipId"
        loading={isFetching}
        dataSource={data ?? []}
        locale={{ emptyText: t('organizations.invitations.none') }}
        pagination={false}
        columns={[
          { title: t('organizations.name'), dataIndex: 'organizationName' },
          {
            title: t('organizations.description'),
            dataIndex: 'organizationDescription',
          },
          {
            title: t('organizations.invitations.role'),
            dataIndex: 'role',
            render: (role: string) => t(`organizations.role.${role}`),
          },
          {
            title: t('organizations.invitations.invitedBy'),
            dataIndex: 'invitedBy',
          },
          {
            title: t('organizations.invitations.expiresAt'),
            dataIndex: 'expiresAt',
            render: (value: string) =>
              intl.formatDate(value, { dateStyle: 'medium' }),
          },
          {
            title: t('organizations.members.actions'),
            key: 'actions',
            render: (_, invitation) => (
              <Space>
                <Button
                  type="primary"
                  size="small"
                  onClick={answer(() => accept(invitation))}
                >
                  {t('organizations.invitations.accept')}
                </Button>
                <Button
                  size="small"
                  onClick={answer(() => decline(invitation))}
                >
                  {t('organizations.invitations.decline')}
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </Card>
  );
}
