#include <DHT.h>
#include <avr/interrupt.h>
DHT dht(9,DHT11);
const bool ACTIVE_BUZZER=false;
const int SOUND_ACTIVE_LEVEL=LOW;
volatile bool pulse=false;
ISR(PCINT2_vect){if(digitalRead(5)==SOUND_ACTIVE_LEVEL)pulse=true;}
bool occupied=false, armed=false, blocked=false, motion=false, co=false, sound=false, buzzing=false, ready=false, muted=false;
unsigned long lastRange=0,lastMotion=0,lastStatus=0,lastTemp=0,soundStart=0,quietStart=0,offAt=0,beepStart=0;
unsigned long entries=0, exits=0; byte nearN=0,clearN=0,beeps=0;
float cm=-1,temp=NAN,hum=NAN;
void buzzer(bool on){if(on==buzzing)return; buzzing=on; if(on){if(ACTIVE_BUZZER)digitalWrite(8,HIGH);else tone(8,2300);}else{noTone(8);digitalWrite(8,LOW);offAt=millis();}}
void setup(){Serial.begin(115200);pinMode(2,INPUT);pinMode(5,INPUT);pinMode(6,OUTPUT);pinMode(7,INPUT);pinMode(8,OUTPUT);pinMode(13,OUTPUT);dht.begin();PCIFR=_BV(PCIF2);PCMSK2|=_BV(PCINT21);PCICR|=_BV(PCIE2);Serial.println(F("BathSafe bench prototype | CO simulated only"));}
void loop(){unsigned long now=millis();
if(Serial.available()){String cmd=Serial.readStringUntil('\n');cmd.trim();if(cmd=="CO_TEST"){co=true;muted=false;Serial.println(F("[CO DEMO] 85 ppm simulated"));}else if(cmd=="CO_RESET")co=false;else if(cmd=="RESET_ALARM"){co=false;sound=false;muted=false;}else if(cmd=="SILENCE_SIREN")muted=true;else if(cmd=="EMPTY"){occupied=false;armed=false;blocked=false;}else if(cmd=="BUZZER_TEST"){beeps=2;beepStart=now;muted=false;}}
if(now>=60000){motion=digitalRead(2);if(motion)lastMotion=now;}
if(now-lastRange>=60){lastRange=now;digitalWrite(6,LOW);delayMicroseconds(2);digitalWrite(6,HIGH);delayMicroseconds(10);digitalWrite(6,LOW);unsigned long us=pulseIn(7,HIGH,25000);cm=us?us*.01715:-1;nearN=(cm>=2&&cm<=35)?min(3,nearN+1):0;clearN=(cm>=45&&cm<=400)?min(3,clearN+1):0;if(now>=60000){if(clearN>=3){if(blocked&&lastMotion&&now-lastMotion<=4000){occupied=!occupied;if(occupied){entries++;Serial.println(F("[ENTRY] Inferred entry"));beeps=1;}else{exits++;Serial.println(F("[EXIT] Inferred exit"));beeps=2;}beepStart=now;}blocked=false;armed=true;}if(armed&&nearN>=2){blocked=true;armed=false;}}}
noInterrupts();bool hit=pulse;pulse=false;interrupts();bool loud=digitalRead(5)==SOUND_ACTIVE_LEVEL;
if(sound&&now-soundStart>=8000)sound=false;if(beeps&&now-beepStart>=300UL*beeps)beeps=0;
if(buzzing||co||sound||beeps||now-offAt<300){ready=false;quietStart=now;}else if(!loud&&!hit){if(now-quietStart>=200)ready=true;}else{quietStart=now;if(ready){sound=true;muted=false;soundStart=now;ready=false;buzzer(true);Serial.println(F("[ALERT] Loud sound - possible distress"));}}
buzzer(!muted&&((co||sound)?now%600<350:(beeps&&((now-beepStart)%300<150))));digitalWrite(13,(co||sound)?now%500<250:motion);
if(now-lastTemp>=2500){lastTemp=now;temp=dht.readTemperature();hum=dht.readHumidity();}
if(now-lastStatus>=3000){lastStatus=now;Serial.println(F("--- BATHSAFE LIVE ---"));Serial.print(F("Motion: "));Serial.println(motion);Serial.print(F("Distance cm (-1 invalid): "));Serial.println(cm);Serial.print(F("Occupied (inferred): "));Serial.println(occupied);Serial.print(F("Entries / exits: "));Serial.print(entries);Serial.print('/');Serial.println(exits);Serial.print(F("Sound DO: "));Serial.println(digitalRead(5));Serial.print(F("Temperature C: "));Serial.println(temp);Serial.print(F("Humidity %: "));Serial.println(hum);Serial.print(F("CO DEMO: "));Serial.println(co?F("ALARM"):F("IDLE"));}}
