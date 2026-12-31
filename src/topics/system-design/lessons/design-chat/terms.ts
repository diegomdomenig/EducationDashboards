export default {
  "persistent-connection": {
    "term": "Persistent connection",
    "def": "A connection kept open between a device and a server so that either side can send at any time."
  },
  "connection-server": {
    "term": "Connection server",
    "def": "A server whose job is to hold open connections and pass messages to the devices on them."
  },
  "conversation-number": {
    "term": "Conversation number",
    "def": "A consecutive number given to each message within one conversation, which fixes its order and makes gaps visible."
  },
  "catch-up": {
    "term": "Catch-up",
    "def": "Asking for everything after the last item received without a gap."
  },
  "heartbeat": {
    "term": "Heartbeat",
    "def": "A small message sent at regular intervals over an open connection to show that both ends are still there."
  },
  "presence": {
    "term": "Presence",
    "def": "An estimate of whether a person is online, based on when a device was last heard from."
  },
  "reconnection-surge": {
    "term": "Reconnection surge",
    "def": "The load created when many devices lose their connections together and all try to return."
  },
  "end-to-end-encryption": {
    "term": "End-to-end encryption",
    "def": "Encryption in which only the participants' devices, and not the service, can read the contents."
  }
}
