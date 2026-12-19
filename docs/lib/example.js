import {parse,defaults} from './model.js'
export function example(){
  return {title:'Kurgusal örnek · Bilgisayar Mühendisliği · Aydere Üniversitesi → Veloria Teknik Üniversitesi (ikisi de kurgusal)',rules:{...defaults},groups:[],
    home:parse(`BLM202;Veri Yapıları;6;Bahar;Zorunlu;Implement linked lists, stacks, queues and trees. Analyze algorithm complexity.
BLM204;İşletim Sistemleri;5;Bahar;Zorunlu;Compare process scheduling, memory management and concurrency.
BLM206;Veritabanı Sistemleri;5;Bahar;Zorunlu;Design relational databases, write SQL queries and apply normalization.
BLM208;Bilgisayar Ağları;5;Bahar;Zorunlu;Explain network protocols, routing and security.
MAT212;Olasılık ve İstatistik;5;Bahar;Zorunlu;Use probability distributions, variance and hypothesis testing.
BLM216;Makine Öğrenmesi;4;Bahar;Seçmeli;Evaluate classification, clustering and regression models.`,'home'),
    away:parse(`CS211;Data Structures;6;Bahar;English;Implement linked lists, stacks, queues and trees. Evaluate algorithm complexity.
CS225;Operating Systems;5;Bahar;English;Analyze process scheduling, memory management and concurrency.
DB201;Relational Databases;3;Bahar;English;Design relational databases and apply normalization.
DB202;SQL Lab;2;Bahar;English;Write SQL queries and manage transactions.
NET210;Computer Networks;5;Bahar;English;Explain network protocols, routing and network security.
ST205;Probability and Statistics;5;Bahar;English;Apply probability distributions, variance and hypothesis testing.
AI204;Machine Learning;4;Bahar;English;Evaluate classification, clustering and regression models.
SE220;Software Engineering;5;Bahar;English;Document requirements and design software tests.
BUS204;Project Management;4;Bahar;English;Plan a project budget and analyze risk.`,'away')}
}
