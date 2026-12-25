import { router } from 'expo-router';
import React from 'react';
import { IconName, ListGroup, ListRow, Screen } from '../../components/ui';
import { TOOLS } from '../../data/reference';

const ICONS: Record<string, IconName> = {
  subnet: 'calculator',
  convert: 'code',
  wildcard: 'puzzle',
  ports: 'server',
  ad: 'map',
  cheatsheet: 'document',
};

export default function Toolbox() {
  return (
    <Screen>
      <ListGroup>
        {TOOLS.map((t) => (
          <ListRow key={t.id} icon={ICONS[t.id]} title={t.title} subtitle={t.body} onPress={() => router.push({ pathname: '/toolbox/[tool]', params: { tool: t.id } })} />
        ))}
      </ListGroup>
    </Screen>
  );
}
