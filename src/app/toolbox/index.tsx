import { router } from 'expo-router';
import React from 'react';
import { ListGroup, ListRow, Screen } from '../../components/ui';
import { TOOL_ICONS, TOOLS } from '../../data/reference';

export default function Toolbox() {
  return (
    <Screen>
      <ListGroup>
        {TOOLS.map((t) => (
          <ListRow key={t.id} icon={TOOL_ICONS[t.id]} title={t.title} subtitle={t.body} onPress={() => router.push({ pathname: '/toolbox/[tool]', params: { tool: t.id } })} />
        ))}
      </ListGroup>
    </Screen>
  );
}
