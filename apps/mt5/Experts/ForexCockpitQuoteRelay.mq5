#property strict
#property version   "0.1.0"
#property description "Read-only quote relay for Forex Intelligence Cockpit; never trades or changes charts."

input string RelayURL = "http://127.0.0.1:8765/quotes";
input string RelayId = "";
input string LocalRelayToken = "";
input string SymbolMap = "EURUSD=EURUSD,USDJPY=USDJPY,EURJPY=EURJPY,US30=US30,NAS100=NAS100,SPX500=SPX500,XAUUSD=XAUUSD,XAGUSD=XAGUSD,WTI=WTI,BRENT=BRENT,DXY=DXY,VIX=VIX";

#define TIMER_SECONDS 5
#define MAX_SYMBOLS 12

string g_canonical[MAX_SYMBOLS];
string g_broker[MAX_SYMBOLS];
int g_symbol_count = 0;
ulong g_last_sequence = 0;
bool g_can_send = false;

bool IsAllowedCanonical(const string symbol)
{
   return symbol == "EURUSD" || symbol == "USDJPY" || symbol == "EURJPY" ||
          symbol == "US30" || symbol == "NAS100" || symbol == "SPX500" ||
          symbol == "XAUUSD" || symbol == "XAGUSD" || symbol == "WTI" ||
          symbol == "BRENT" || symbol == "DXY" || symbol == "VIX";
}

bool IsRelayIdValid(const string value)
{
   int length = StringLen(value);
   if(length < 1 || length > 96) return false;
   for(int i = 0; i < length; i++)
   {
      ushort c = StringGetCharacter(value, i);
      if(!((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') ||
           (c >= '0' && c <= '9') || c == '.' || c == '_' || c == ':' || c == '-')) return false;
   }
   return true;
}

bool IsTokenValid(const string value)
{
   int length = StringLen(value);
   if(length < 32 || length > 256) return false;
   for(int i = 0; i < length; i++)
   {
      ushort c = StringGetCharacter(value, i);
      if(!((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') ||
           (c >= '0' && c <= '9') || c == '.' || c == '_' || c == '~' || c == '-')) return false;
   }
   return true;
}

bool IsLoopbackRelayUrl(const string value)
{
   const string prefix = "http://127.0.0.1:";
   if(StringFind(value, prefix) != 0 || StringFind(value, "/quotes") != StringLen(value) - 7) return false;
   if(StringFind(value, "?") >= 0 || StringFind(value, "#") >= 0 || StringFind(value, "@") >= 0) return false;
   int port_start = StringLen(prefix);
   int path_start = StringFind(value, "/quotes");
   if(path_start <= port_start) return false;
   int port = (int)StringToInteger(StringSubstr(value, port_start, path_start - port_start));
   if(port < 1 || port > 65535) return false;
   for(int i = port_start; i < path_start; i++)
   {
      ushort c = StringGetCharacter(value, i);
      if(c < '0' || c > '9') return false;
   }
   return true;
}

bool ParseSymbolMap()
{
   string entries[];
   int count = StringSplit(SymbolMap, ',', entries);
   if(count < 1 || count > MAX_SYMBOLS) return false;

   for(int i = 0; i < count; i++)
   {
      string pair[];
      if(StringSplit(entries[i], '=', pair) != 2) return false;
      StringTrimLeft(pair[0]);
      StringTrimRight(pair[0]);
      StringTrimLeft(pair[1]);
      StringTrimRight(pair[1]);
      if(!IsAllowedCanonical(pair[0]) || StringLen(pair[1]) < 1 || StringLen(pair[1]) > 32) return false;
      for(int c = 0; c < StringLen(pair[1]); c++)
      {
         ushort ch = StringGetCharacter(pair[1], c);
         if(!((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') ||
              (ch >= '0' && ch <= '9') || ch == '.' || ch == '_' || ch == '-')) return false;
      }
      for(int previous = 0; previous < i; previous++)
      {
         if(g_canonical[previous] == pair[0]) return false;
      }
      g_canonical[i] = pair[0];
      g_broker[i] = pair[1];
   }
   g_symbol_count = count;
   return true;
}

string QuoteTimestampUtc(const datetime source_time)
{
   MqlDateTime parts;
   if(!TimeToStruct(source_time, parts)) return "";
   return StringFormat("%04d-%02d-%02dT%02d:%02d:%02d.000Z",
                       parts.year, parts.mon, parts.day, parts.hour, parts.min, parts.sec);
}

int OnInit()
{
   if(!IsLoopbackRelayUrl(RelayURL))
   {
      Print("Relay URL must use the 127.0.0.1 loopback address and /quotes path; quote sending disabled.");
      return INIT_PARAMETERS_INCORRECT;
   }
   if(!ParseSymbolMap())
   {
      Print("SymbolMap is invalid or contains a symbol outside the fixed allowlist; quote sending disabled.");
      return INIT_PARAMETERS_INCORRECT;
   }

   g_can_send = IsRelayIdValid(RelayId) && IsTokenValid(LocalRelayToken);
   if(!g_can_send)
      Print("RelayId or LocalRelayToken is not configured; quote sending is disabled until both are configured.");

   if(!EventSetTimer(TIMER_SECONDS))
   {
      Print("Could not start the five-second quote timer.");
      return INIT_FAILED;
   }
   return INIT_SUCCEEDED;
}

void OnDeinit(const int reason)
{
   EventKillTimer();
}

void OnTimer()
{
   if(!g_can_send || g_symbol_count < 1) return;

   string items = "";
   int included = 0;
   datetime now_utc = TimeGMT();
   for(int i = 0; i < g_symbol_count; i++)
   {
      MqlTick tick;
      if(!SymbolInfoTick(g_broker[i], tick)) continue;
      if(tick.time <= 0 || tick.bid <= 0.0 || tick.ask <= 0.0 || tick.ask < tick.bid || tick.last < 0.0) continue;
      long age_seconds = (long)now_utc - (long)tick.time;
      if(age_seconds < -5 || age_seconds > 15) continue;

      double spread = tick.ask - tick.bid;
      if(spread < 0.0 || spread > 1000000.0) continue;

      string timestamp = QuoteTimestampUtc(tick.time);
      if(timestamp == "") continue;
      if(included > 0) items += ",";
      items += StringFormat("{\"symbol\":\"%s\",\"broker_symbol\":\"%s\",\"timestamp\":\"%s\",\"bid\":%s,\"ask\":%s,\"last\":%s,\"spread\":%s}",
                            g_canonical[i], g_broker[i], timestamp,
                            DoubleToString(tick.bid, 16), DoubleToString(tick.ask, 16),
                            DoubleToString(tick.last, 16), DoubleToString(spread, 16));
      included++;
   }
   if(included == 0) return;

   ulong sequence = (ulong)TimeGMT() * 1000 + (GetTickCount64() % 1000);
   if(sequence <= g_last_sequence) sequence = g_last_sequence + 1;
   g_last_sequence = sequence;
   string body = StringFormat("{\"relay_id\":\"%s\",\"sequence\":%I64u,\"quotes\":[%s]}", RelayId, sequence, items);

   uchar utf8_data[];
   char request_data[];
   char response_data[];
   string response_headers;
   int converted = StringToCharArray(body, utf8_data, 0, WHOLE_ARRAY, CP_UTF8);
   if(converted <= 1)
   {
      Print("Could not encode relay request; next five-second tick will retry.");
      return;
   }
   ArrayResize(request_data, converted - 1);
   for(int byte_index = 0; byte_index < converted - 1; byte_index++)
      request_data[byte_index] = (char)utf8_data[byte_index];
   string headers = "Content-Type: application/json\r\nAuthorization: Bearer " + LocalRelayToken + "\r\n";
   ResetLastError();
   int status = WebRequest("POST", RelayURL, headers, 8000, request_data, response_data, response_headers);
   if(status < 200 || status >= 300)
   {
      int error_code = GetLastError();
      PrintFormat("Local quote relay did not accept the batch (HTTP/status %d, terminal error %d); reconnect on next timer.", status, error_code);
      return;
   }
}
