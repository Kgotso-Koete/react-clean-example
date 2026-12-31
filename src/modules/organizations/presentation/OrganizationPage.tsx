// One organization's page (plan 6, Step 3): its name and description, my role
// there and how many accepted members it has (WORG.D5.OM.J4.A1), then who is
// in it: usernames and roles only, invitations marked pending, with when they
// expire, or expired (WORG.D3.OM.J3.A1). An organization I'm not in shows the
// app's own "not found", never "no access" (WORG.D1.US.J2.A1). The page is
// handed what it can do (OrganizationRoute).
import { useIntl } from '@shared/i18n';
import { useQuery } from '@tanstack/react-query';
import { Card, Result, Space, Table, Typography } from 'antd';
import type { SorterResult } from 'antd/es/table/interface';
import { type ReactNode, useState } from 'react';
import { type Member, type MemberSort, memberState } from '../domain/Member';
import type { Organization } from '../domain/Organization';
import type { MembersPage } from '../use-cases/OrganizationsGateway';
import { type MembersRequest, NOT_FOUND } from '../use-cases/oneOrganization';
import { Refused } from '../use-cases/Refused';

export type OrganizationActions = {
  load: () => Promise<Organization>;
  loadMembers: (request: MembersRequest) => Promise<MembersPage>;
};

type Props = OrganizationActions & {
  // What Step 4 adds (OrganizationScreen): the actions on the organization
  // and each row, and a message above the members.
  extra?: (organization: Organization) => ReactNode;
  rowActions?: (organization: Organization, member: Member) => ReactNode;
  notice?: ReactNode;
};

export default function OrganizationPage({
  load,
  loadMembers,
  extra,
  rowActions,
  notice,
}: Props) {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const [request, setRequest] = useState<MembersRequest>({ page: 1 });
  const organization = useQuery({
    queryKey: ['organizations', 'one'],
    queryFn: load,
    retry: false,
  });
  const members = useQuery({
    queryKey: ['organizations', 'members', request],
    queryFn: () => loadMembers(request),
    enabled: organization.isSuccess,
    retry: false,
  });

  const error = organization.error;
  if (error instanceof Refused && error.message === NOT_FOUND) {
    return (
      <Result status="404" title="404" subTitle={t('pages.404.subTitle')} />
    );
  }
  if (!organization.data) return <Card loading />;
  const shown = organization.data;
  const when = (value: string) =>
    intl.formatDate(value, { dateStyle: 'medium' });

  return (
    <Card
      title={
        <Typography.Title level={3} style={{ margin: 0 }}>
          {shown.name}
        </Typography.Title>
      }
      extra={extra?.(shown)}
    >
      <Space direction="vertical" style={{ marginBottom: 16 }}>
        <Typography.Text>{shown.description}</Typography.Text>
        <Typography.Text>
          {t('organizations.myRoleIs', {
            role: t(`organizations.role.${shown.role}`),
          })}
        </Typography.Text>
        <Typography.Text>
          {t('organizations.members.count', {
            count: members.data?.memberCount ?? shown.memberCount,
          })}
        </Typography.Text>
      </Space>
      {notice}
      <Table<Member>
        rowKey="membershipId"
        loading={members.isFetching}
        dataSource={members.data?.members ?? []}
        columns={[
          { title: t('organizations.members.username'), dataIndex: 'username' },
          {
            title: t('organizations.members.role'),
            dataIndex: 'role',
            key: 'role',
            sorter: true,
            render: (role: string) => t(`organizations.role.${role}`),
          },
          {
            title: t('organizations.members.state'),
            key: 'state',
            render: (_, member) => {
              const state = memberState(member);
              if (state === 'pending') {
                return t('organizations.members.pending', {
                  date: when(member.expiresAt ?? ''),
                });
              }
              if (state === 'expired')
                return t('organizations.members.expired');
              return t('organizations.members.since', {
                date: when(member.acceptedAt ?? ''),
              });
            },
          },
          ...(rowActions
            ? [
                {
                  title: t('organizations.members.actions'),
                  key: 'actions',
                  render: (_: unknown, member: Member) =>
                    rowActions(shown, member),
                },
              ]
            : []),
        ]}
        pagination={{
          current: request.page,
          pageSize: 20,
          total: members.data?.total ?? 0,
        }}
        onChange={(pagination, _filters, sorter) => {
          const sort = sorter as SorterResult<Member>;
          setRequest({
            page: pagination.current,
            sortBy: sort.order ? (sort.columnKey as MemberSort) : undefined,
            order: sort.order === 'descend' ? 'desc' : 'asc',
          });
        }}
      />
    </Card>
  );
}
