#!/bin/bash
# Mission Control Data Feed Script
# Updates mission-control.json with latest system data

WORKSPACE="/home/smudgy/.openclaw/workspace"
OUTPUT="$WORKSPACE/mission-control/mission-control.json"
TASKS_FILE="$WORKSPACE/mission-control/data/tasks.json"
STATE_FILE="$WORKSPACE/mission-control/data/state.json"

NOW=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
TODAY=$(date -u +"%Y-%m-%d")

# Read existing tasks data if available
if [ -f "$TASKS_FILE" ]; then
    TASKS_DATA=$(cat "$TASKS_FILE")
else
    TASKS_DATA='{"tasks": [], "lastUpdated": "'"$NOW"'"}'
fi

# Read existing state if available
if [ -f "$STATE_FILE" ]; then
    STATE_DATA=$(cat "$STATE_FILE")
else
    STATE_DATA='{"focusMode": false, "activeProject": null}'
fi

# Count active tasks
ACTIVE_COUNT=$(echo "$TASKS_DATA" | grep -o '"completed": false' | wc -l)
COMPLETED_COUNT=$(echo "$TASKS_DATA" | grep -o '"completed": true' | wc -l)

# Check focus status
FOCUS_ACTIVE="false"
if [ -f "$WORKSPACE/.focus-active" ]; then
    FOCUS_ACTIVE="true"
fi

# Get system uptime info
UPTIME=$(uptime -p 2>/dev/null || echo "unknown")

# Generate JSON output
cat > "$OUTPUT" << EOF
{
  "metadata": {
    "updatedAt": "$NOW",
    "version": "1.0",
    "source": "mission-control-data-feed"
  },
  "summary": {
    "activeTasks": $ACTIVE_COUNT,
    "completedTasks": $COMPLETED_COUNT,
    "focusMode": $FOCUS_ACTIVE,
    "systemUptime": "$UPTIME"
  },
  "tasks": $(cat "$TASKS_FILE" 2>/dev/null || echo '{}'),
  "state": $(cat "$STATE_FILE" 2>/dev/null || echo '{}'),
  "timestamp": $(date +%s)
}
EOF

echo "Mission Control data updated at $NOW"
