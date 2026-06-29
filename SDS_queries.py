#app/queries/SDS_queries.py
PIVOT_QUERIES = {
    "DIFFERENT_STANDARDS": {
        "sql": """with new_statuses as (select id,code,name,(case when code='p' then 'D' else statuses_category end ) statuses_category,
    (case when code='7' then 1
            when  code='b' then 2
            when  code='3' then 3
            when  code='t' then 4
            when  code='s' then 5
            when  code='c' then 6
            when  code='m' then 7
            when  code='n' then 8
            when  code='1' then 9
            when  code='5' then 10
            when  code='6' then 11
            when  code='v' then 12
            when  code='q' then 13
            when  code='9' then 14
            when  code='d' then 15
            when  code='2' then 16
            when  code='l' then 17
            when  code='r' then 18
            when  code='k' then 19
            when  code='15' then 20
            when  code='o' then 21
            when  code='8' then 22
            when  code='z' then 23
            when  code='h' then 24
            when  code='13' then 25
            when  code='14' then 26
            when  code='4' then 27
            when  code='g' then 28
            when  code='e' then 29
            when  code='16' then 30
            when  code ='i' then 31
            when  code ='w'  then 32
            when  code ='u'  then 33
            when  code ='10'  then 34
            when  code='j' then 35
            when  code='G' then 36
            when  code='12' then 37
            when  code='y' then 38
            when  code='p' then 39	
            end) levels
            from dgapr_case_statuses order by statuses_category ),
    case_statuses as (select * from new_statuses where levels is not null order by levels),
            ll as (select distinct identity_id,detention_beginning_date,max(arrival_date) arrival_date from dgapr_detention inner join dgapr_detained_identity on identity_id=dgapr_detained_identity.id
            where date(effective_release_date)=$1 and release_type_id =2 group by identity_id,detention_beginning_date),

    det1 as (select distinct identity_id,detention_beginning_date from ll except select identity_id,detention_beginning_date from dgapr_detention where effective_release_date is null or release_type_id  <>2),

    det as (select ll.identity_id , ll.arrival_date from  ll inner join det1 on ll.identity_id=det1.identity_id and ll.detention_beginning_date=det1.detention_beginning_date),

     mm as (select distinct detention_id,max(study_type_id) study_type_id from dgapr_suit_form
            inner join dgapr_study_type on dgapr_study_type.id=study_type_id
            where study_type_id in (1,2,3,4,5) group by detention_id),

    oo as (select dgapr_study_type.study_type_description study_type_description, detention_id from mm inner join  dgapr_study_type on dgapr_study_type.id=mm.study_type_id),

    detention_all1 as ((select distinct dgapr_detention.id detention_id,date_part('year',age($1,birthday)) age,sex,establishment_id,recidivist,
            ( case when detained_nationality_rel.detained_id is not null then array_to_string(array_agg(distinct res_country.arabic_country_name),'-') else 'بدون جنسية' end) "الجنسية",
            (case when res_country_state."name" is null then 'بدون ولاية الإقامة' else res_country_state."name" end) as "ولاية الإقامة",
            (case when education_level='I' then 'أمي' when education_level='P' then 'إبتدائي' when education_level='M' then 'متوسط'
             when education_level='S' then 'ثانوي' when education_level='U' then 'جامعي' else 'بدون مستوى' end) "المستوى الدراسي عند الدخول",

           (case 
                   when study_type_description is null and education_level='I' then 'أمي'
                   when study_type_description is null and education_level='P' then 'إبتدائي'
                   when study_type_description is null and education_level='M' then 'متوسط'
                   when study_type_description is null and education_level='S' then 'ثانوي'
                   when study_type_description is null and education_level='U' then 'جامعي'
                   when (study_type_description in ('محو الأمية')) and education_level='P' then 'إبتدائي'
                   when (study_type_description in ('محو الأمية','إبتدائي')) and education_level='M' then 'متوسط'
                   when (study_type_description in ('محو الأمية','إبتدائي','متوسط')) and education_level='S' then 'ثانوي' 
                   when (study_type_description in ('محو الأمية','إبتدائي','متوسط','ثانوي')) and education_level='U' then 'جامعي'
                   when  study_type_description ='محو الأمية' and education_level in('I')  then study_type_description 
                   when  study_type_description ='إبتدائي' and education_level in('I','P')  then study_type_description 
                   when  study_type_description ='متوسط' and education_level in('I','P','M')  then study_type_description 
                   when  study_type_description ='ثانوي' and education_level in('I','P','M','S')  then study_type_description 
                   when  study_type_description ='جامعي' and education_level in('I','P','M','S','U')  then study_type_description
                   when  study_type_description is not null and education_level is null then study_type_description 
                   when  study_type_description is  null and education_level is null then 'بدون مستوى'
            end)  "المستوى الدراسي الحالي"     
                    from dgapr_detention  left join dgapr_detained_identity on identity_id=dgapr_detained_identity.id
                    left join detained_nationality_rel on detained_id=dgapr_detained_identity.id
                    left join res_country on res_country.id=detained_nationality_rel.country_id
                    left join res_country_state on res_country_state.id=dgapr_detention.residence_state
                    left join oo on oo.detention_id=dgapr_detention.id
                    where 
                     (date(arrival_date)<=$1 and date(effective_release_date)>$1) 
                     or  (date(arrival_date)<=$1 and effective_release_date is null )
                     group by detained_id,dgapr_detention.id ,date_part('year',age($1,birthday)) ,sex,establishment_id,recidivist,res_country_state."name",study_type_description) 
                     union
                     (select distinct dgapr_detention.id detention_id,date_part('year',age($1,birthday)) age,sex,establishment_id,recidivist,
                     ( case when detained_nationality_rel.detained_id is not null then array_to_string(array_agg(distinct res_country.arabic_country_name),'-') else 'بدون جنسية' end) "الجنسية",
                     (case when res_country_state."name" is null then 'بدون ولاية الإقامة' else res_country_state."name" end) as "ولاية الإقامة",
                     (case when education_level='I' then 'أمي' when education_level='P' then 'إبتدائي' when education_level='M' then 'متوسط'
                     when education_level='S' then 'ثانوي' when education_level='U' then 'جامعي' else 'بدون مستوى' end) "المستوى الدراسي عند الدخول",
                     (case 
                           when study_type_description is null and education_level='I' then 'أمي'
                           when study_type_description is null and education_level='P' then 'إبتدائي'
                           when study_type_description is null and education_level='M' then 'متوسط'
                           when study_type_description is null and education_level='S' then 'ثانوي'
                           when study_type_description is null and education_level='U' then 'جامعي'
                           when (study_type_description in ('محو الأمية')) and education_level='P' then 'إبتدائي'
                           when (study_type_description in ('محو الأمية','إبتدائي')) and education_level='M' then 'متوسط'
                           when (study_type_description in ('محو الأمية','إبتدائي','متوسط')) and education_level='S' then 'ثانوي' 
                           when (study_type_description in ('محو الأمية','إبتدائي','متوسط','ثانوي')) and education_level='U' then 'جامعي'
                           when  study_type_description ='محو الأمية' and education_level in('I')  then study_type_description 
                           when  study_type_description ='إبتدائي' and education_level in('I','P')  then study_type_description 
                           when  study_type_description ='متوسط' and education_level in('I','P','M')  then study_type_description 
                           when  study_type_description ='ثانوي' and education_level in('I','P','M','S')  then study_type_description 
                           when  study_type_description ='جامعي' and education_level in('I','P','M','S','U')  then study_type_description
                           when  study_type_description is not null and education_level is null then study_type_description 
                           when  study_type_description is  null and education_level is null then 'بدون مستوى'
                            end) "المستوى الدراسي الحالي"
                      from dgapr_detention  left join dgapr_detained_identity on identity_id=dgapr_detained_identity.id inner join det on dgapr_detention.identity_id=det.identity_id and  dgapr_detention.arrival_date=det.arrival_date
                     left join detained_nationality_rel on detained_id=dgapr_detained_identity.id
                    left join res_country on res_country.id=detained_nationality_rel.country_id
                    left join res_country_state on res_country_state.id=dgapr_detention.residence_state
                    left join oo on oo.detention_id=dgapr_detention.id
                    group by detained_id,dgapr_detention.id ,date_part('year',age($1,birthday)) ,sex,establishment_id,recidivist,res_country_state."name",study_type_description

                     )
                     ) ,
     detention_all as (select detention_id,
                ( CASE
                      WHEN (age) <=16  THEN '16'
                      WHEN (age) >16 and  (age) <18  THEN '16-18'
                      WHEN (age) >=18 and (age) <21 THEN '18-21'
                      WHEN (age) >=21 and (age) <25  THEN '21-25'
                      WHEN (age) >=25 and (age) <30  THEN '25-30'
                      WHEN (age) >=30 and (age) <40 THEN '30-40'
                      WHEN (age) >=40 and (age) <50  THEN '40-50'
                      WHEN (age) >=50 and (age) <60  THEN '50-60'
                      WHEN (age) >=60  THEN '60'
                      WHEN (age) is null  THEN 'غير محدد'
                END
                    ) "الفئة العمرية",
               ( CASE
                      WHEN  sex ='H' and age>=18  THEN 'رجال'
                      WHEN  sex ='F' and age>=18 THEN 'نساء'
                      WHEN   age<18 and sex ='F' THEN 'أحداث إناث'
                      WHEN   age<18 and sex ='H' THEN 'أحداث ذكور'
                      WHEN sex  is null  THEN 'غير محدد'
                END
                    ) الفئة	from detention_all1),
    max_dates as (select distinct detention_all.detention_id,"الفئة العمرية","الفئة", case_id,max( case_status_start_date ) max_date from
               detention_all left join dgapr_case on detention_all.detention_id=dgapr_case.detention_id
    					 left join dgapr_case_status on case_id=dgapr_case.id 
    					 where date(case_status_start_date)<=$1
    					 group by detention_all.detention_id,"الفئة العمرية","الفئة",case_id),

    min_statuses_code as (select distinct min(statuses_category) statuses_category,min(levels) levels,max_dates.detention_id,"الفئة العمرية","الفئة" from max_dates left join dgapr_case_status cs on cs.case_id=max_dates.case_id 
            and cs.case_status_start_date=max_dates.max_date
            left join case_statuses on case_statuses.id=cs.case_statuses_id
            group by max_dates.detention_id,"الفئة العمرية","الفئة"),
            /*count_levels as (select distinct "الفئة العمرية","الفئة",case_statuses.statuses_category,case_statuses.name, detention_id from case_statuses left join min_statuses_code on min_statuses_code.levels=case_statuses.levels where detention_id is not null ),*/
		max_case_type as (select distinct det.id ,max(case_type) case_type from dgapr_detention det inner join detention_all1 on det.id=detention_id inner join dgapr_case ca on ca.detention_id=det.id
		group by det.id),


    status_is_null as (select distinct detention_id,"الفئة العمرية","الفئة" from detention_all except select detention_id,"الفئة العمرية","الفئة" from min_statuses_code),
    final_1 as (select *  from min_statuses_code union select 'لم تسجل له وضعية القضية' as statuses_category, 400 as levels,detention_id,"الفئة العمرية","الفئة"  from status_is_null),
    yy as (select (case when final_1.statuses_category='C' then 'محكوم عليهم نهائيا'
    							when final_1.statuses_category='B' then 'محكوم عليهم غير نهائي'
    							when final_1.statuses_category='A' then 'متهمون'
    							else final_1.statuses_category end) "وضعية المحبوس",
    				(case when final_1.levels=32 then 'الحكم النهائي' WHEN final_1.levels=400 then 'لم تسجل له وضعية القضية' else case_statuses.name end ) as "الوضعية",detention_all1.detention_id,"الفئة العمرية","الفئة",etab.name "المؤسسة",
    				court.name "مجلس قضاء", court.code,(case when recidivist='P' then 'إبتدائي' else 'ذو سوابق (إنتكاسي)' end) "الطبيعة الإجرامية","الجنسية","ولاية الإقامة","المستوى الدراسي الحالي",
    				"المستوى الدراسي عند الدخول",
						(case when case_type=2 then 'قضايا التخرب و الإرهاب' else 'قضايا عادية' end) "نوع القضية"
    				from final_1 left join case_statuses on case_statuses.levels=final_1.levels
    				inner join detention_all1 on detention_all1.detention_id=final_1.detention_id
						inner join max_case_type on detention_all1.detention_id=max_case_type.id
    				inner join res_company etab on etab.id=detention_all1.establishment_id
    				inner join res_company court on etab.court_id=court.id
    				where detention_all1.detention_id is not null),
    rr as (select distinct code,"مجلس قضاء","المؤسسة","الطبيعة الإجرامية","الفئة","الفئة العمرية","وضعية المحبوس","الوضعية","الجنسية","ولاية الإقامة","المستوى الدراسي عند الدخول","المستوى الدراسي الحالي","نوع القضية", count(distinct detention_id) "عدد المحبوسين" from yy 
    group by code,"مجلس قضاء","المؤسسة","الطبيعة الإجرامية","الفئة","الفئة العمرية","وضعية المحبوس","الوضعية","الجنسية","ولاية الإقامة","المستوى الدراسي عند الدخول","المستوى الدراسي الحالي","نوع القضية" order by code)
    select rr.* from rr
    """,
        "params": ["date_1"]},




    "NEW_ENTRY":{
        "sql":""" with aa as (select distinct id,establishment_id from dgapr_detention where entry_type =4 and
             (date(arrival_date)<=$2 and  date(arrival_date)>=$1)),
        
        bb as (select distinct aa.id detention_id,establishment_id, min(date_mondate) date_mondate from aa    left join dgapr_case on aa.id=detention_id group by establishment_id,aa.id),
        
        dd as (select comp2.code ,comp2.name "مجلس قضاء",comp1.name "المؤسسة",bb.detention_id,(array_agg(distinct dgapr_committal_order.name))[1] as "أمر الإيداع"  from bb  
             left join dgapr_case on bb.detention_id =dgapr_case.detention_id and bb.date_mondate=dgapr_case.date_mondate
                 left join dgapr_committal_order on committal_order_id=dgapr_committal_order.id
             inner join res_company comp1 on comp1.id=establishment_id
             inner join res_company comp2 on comp2.id=comp1.court_id
             group by comp2.code,comp2.name,comp1.name,bb.detention_id),
        
        ff as (select bb.detention_id,min(distinct case_status_start_date) case_status_start_date,array_agg(case_id) case_ids from bb 
                left join dgapr_case on bb.detention_id=dgapr_case.detention_id
                and bb.date_mondate=dgapr_case.date_mondate
                left join dgapr_case_status on case_id=dgapr_case.id  group by bb.detention_id),
        
        rr as (select distinct ff.detention_id,(array_agg(distinct dgapr_case_statuses.name))[1] "الوضعية" from ff 
        left join dgapr_case_status on dgapr_case_status.case_status_start_date=ff.case_status_start_date and (case_id =Any(case_ids))
            left join dgapr_case_statuses on dgapr_case_statuses.id=case_statuses_id group by ff.detention_id )
        select  code,"مجلس قضاء","المؤسسة","أمر الإيداع",(case when "الوضعية" is not null then "الوضعية" else 'بدون وضعية' end) "الوضعية",count(distinct dd.detention_id) "عدد المحبوسين" from dd inner join rr on rr.detention_id=dd.detention_id group by  code,"مجلس قضاء","المؤسسة","أمر الإيداع","الوضعية"
        order by code
        """,
        "params": ["start_date","end_date"]},

    "RELEASED":{
        "sql":"""with ee as (select distinct detention_beginning_date,identity_id,id,date(arrival_date) arrival_date,date(effective_release_date) effective_release_date,establishment_id,release_type_id,entry_type  
        from dgapr_detention where (date(arrival_date)<=$2 and date(arrival_date)>=$1 and entry_type=4) 
        or (date(effective_release_date)<=$2 and date(effective_release_date)>=$1 and release_type_id<>2))

        select comp2.code  "رمز المجلس",comp1.code code2,comp2.name "مجلس قضاء",comp1.name "المؤسسة",dgapr_entry_type.name "نوع الدخول",dgapr_release_type.name "نوع الخروج",
        count(distinct ee.id ) filter (where arrival_date<=$2 and arrival_date>=$1 and entry_type=4) "المودعين الجدد" ,
        count(distinct ee.id ) filter (where effective_release_date<=$2 and effective_release_date>=$1 and release_type_id<>2) "المفرج عنهم" 
        from ee 
        inner join dgapr_entry_type on dgapr_entry_type.id=entry_type
        inner join res_company comp1 on comp1.id=ee.establishment_id
        inner join res_company comp2 on comp2.id=comp1.court_id
        left join dgapr_release_type on dgapr_release_type.id=release_type_id
        group by comp2.code,comp1.code ,comp2.name,comp1.name,dgapr_release_type.name,dgapr_entry_type.name
""",
        "params": ["start_date","end_date"]},



    "DRUG" :{
        "sql": """with ll as (select distinct identity_id,detention_beginning_date,max(arrival_date) arrival_date,max(effective_release_date) effective_release_date from dgapr_detention left join dgapr_detained_identity on identity_id=dgapr_detained_identity.id
                where date(effective_release_date)=date(now()) and release_type_id =2 group by identity_id,detention_beginning_date,effective_release_date),
                det1 as (select distinct identity_id,detention_beginning_date from ll except select identity_id,detention_beginning_date from dgapr_detention where effective_release_date is null or release_type_id  <>2),
                det as (select distinct ll.identity_id , ll.arrival_date,ll.effective_release_date from  ll inner join det1 on ll.identity_id=det1.identity_id and ll.detention_beginning_date=det1.detention_beginning_date),
                global_detention as (select distinct identity_id , arrival_date,effective_release_date from dgapr_detention where effective_release_date is null union select * from det),
                
                condi as (select det.id,(case when extract(year from effective_release_date) =extract(year from now()) then 1 end ) as o_c_y,
                1 as o_a_y
                from dgapr_detention det where release_type_id=25 ),
                r_condi as (select det.id,(case when extract(year from arrival_date) =extract(year from now()) then 1 end ) as r_c_y,
                1 as r_a_y
                from dgapr_detention det where entry_type=1 ),
                
                oo as(select distinct det.id detention_id,(case
                 when (current_charge like '%ستراد%' or current_charge like '%نقل%') and (current_charge   not like '%متاجر%' and current_charge   not like '%تجار%' and current_charge not like '%عرض%' and  current_charge not like '%ترويج%' and current_charge not like '%ستهلا%' and  current_charge not like '%شخصي%') then 'D' 
                when (current_charge like '%عرض%' or current_charge like '%ترويج%')
                and (current_charge   not like '%جناي%' and current_charge   not like '%متاجر%' and current_charge   not like '%تجار%' and current_charge not like '%ستراد%'  and current_charge not like '%ستهلا%' or current_charge not like '%شخصي%')  then 'B' 
                when ((current_charge   like '%متاجر%' or current_charge   like '%تجار%' or current_charge  like '%بيع%' ) and (current_charge not like '%ستراد%' and current_charge not like '%سمسر%' and current_charge not like '%عرض%' and  current_charge not like '%ترويج%' and current_charge not like '%ستهلا%' and current_charge not like '%شخصي%' )) then 'C'
                when ((current_charge like '%ستهلا%' or current_charge like '%شخصي%') and current_charge   not like '%جناية%') then 'A'
                end) drug  
                from dgapr_detention det 
                inner join global_detention g_det on g_det.identity_id=det.identity_id and g_det.arrival_date=det.arrival_date and (g_det.effective_release_date=det.effective_release_date or det.effective_release_date is null)
                inner join dgapr_case  cas on cas.detention_id=det.id
                inner join dgapr_case_status cass on current_status=cass.id
                inner join dgapr_case_statuses casss on casss.id =case_statuses_id
                left join dgapr_judgment on current_judgment=dgapr_judgment.id
                where (current_charge like '%مخدر%' or current_charge like '%مخذر%' or current_charge like '%مخضر%' or current_charge like '%مخظر%' or  current_charge like '%محذرات%' or  current_charge like '%مجذرات%' or  current_charge like '%محدرات%' or  current_charge like '%قرص%' or current_charge like '%قراص%' or current_charge like '%مهلوس%' or current_charge like '%كوكا%' or current_charge like '%هيروي%' or current_charge like '%مرخ%'  or current_charge  like '%مؤث%' or current_charge  like '%ممنوعات%') and casss.id not in (38,15,29,12) and (judgment_sentence_nature_id not in (1,5,12,14,22) or judgment_sentence_nature_id is null)
                ),
                pp as (select distinct detention_id,max(drug) drug from oo group by detention_id),
                
                pardon1 as (select distinct dgapr_detention.identity_id,max(dgapr_detention.effective_release_date) effective_release_date from dgapr_detention 
                where release_type_id in (28,27,5) group by dgapr_detention.identity_id),
                pardon2 as (select distinct dgapr_detention.identity_id,max(dgapr_detention.effective_release_date) effective_release_date,max(dgapr_detention.arrival_date) arrival_date, 'P' as pardon from dgapr_detention inner join pardon1
                on pardon1.identity_id=dgapr_detention.identity_id where date(arrival_date)>=date(pardon1.effective_release_date) group by dgapr_detention.identity_id
                ),
                
                ff as (select distinct det.identity_id,(case when det.detained_status is null or det.detained_status='' then 'D' else det.detained_status end ) detained_status,det.id detention_id,sex,
                ( CASE
                WHEN  sex ='H' and date_part('year',age(date(now()),birthday))>=18  THEN 'A_H'
                WHEN  sex ='F' and date_part('year',age(date(now()),birthday))>=18 THEN 'A_F'
                WHEN  date_part('year',age(date(now()),birthday))<18 THEN 'M'
                WHEN sex  is null  THEN 'N'
                END
                ) category,max(case_type) case_type,( case when nat.detained_id is not null then array_to_string(array_agg(distinct res_country.arabic_country_name),'-') else 'بدون جنسية' end) nats
                
                from dgapr_detention det inner join global_detention g_det on g_det.identity_id=det.identity_id
                and det.arrival_date=g_det.arrival_date and (det.effective_release_date=g_det.effective_release_date or det.effective_release_date is null)
                
                left join dgapr_detained_identity ident on ident.id =det.identity_id
                left join dgapr_case cs on cs.detention_id=det.id
                left join detained_nationality_rel nat on nat.detained_id=det.identity_id
                left join res_country on res_country.id=nat.country_id
                
                --left join oo on det.id=oo.detention_id
                
                group by 
                det.identity_id,(case when det.detained_status is null or det.detained_status='' then 'D' else det.detained_status end ) ,det.id ,( CASE
                WHEN  sex ='H' and date_part('year',age(date(now()),birthday))>=18  THEN 'A_H'
                WHEN  sex ='F' and date_part('year',age(date(now()),birthday))>=18 THEN 'A_F'
                WHEN  date_part('year',age(date(now()),birthday))<18 THEN 'M'
                WHEN sex  is null  THEN 'N'
                END
                ),sex ,detained_id),
                
                rr as (select distinct sex,ff.identity_id,ff.detention_id,category,detained_status,case_type,nats,drug
                from ff
                left join condi on condi.id=ff.detention_id
                left join r_condi on r_condi.id=ff.detention_id
                
                left join pp on pp.detention_id=ff.detention_id
                --left join pardon1 on pardon1.identity_id=ff.identity_id
                --left join pardon2 on pardon1.identity_id=pardon2.identity_id
                ),
                finals as (select detention_id,(case when sex='H' then 'ذكر' when sex='F' then 'أنثى' else 'بدون جنس' end) "الجنس",
                (case when category='A_H' then 'رجال' when category='A_F' then 'نساء' when category='M' then 'أحداث' when category='N' then 'غير محدد' end) "الفئة",
                (case when detained_status='A' then 'متهم' when detained_status='B' then 'حكم غير نهائي' when detained_status='C' then 'حكم نهائي' when detained_status='T' then 'تحويل' else 'بدون وضعية' end) "وضعية المحبوس",
                ( case when case_type='1' then 'قضايا عادية' when case_type='2' then 'قضايا التخريب و الإرهاب' else 'بدون نوع القضية' end) "االقانون",nats "الجنسية",drug "المخدرات",
                (case when nats like '%جزائر%' then 'الجزائر' 
                      when nats like '%بدون%' then nats else 'أجانب' end) "الجهة"
                 from rr 
                ) 
                select res2.code "رمز المجلس",res1.code "رمز المؤسسة",res2.name "إسم المجلس",res1.name "إسم المؤسسة",(case when det.recidivist='P' then 'إبتدائي' when det.recidivist='R' then 'إنتكاسي' else 'ذو سوابق' end) "طبيعة الإعتياد",
                 (case when "المخدرات"='A' then 'استهلاك' when "المخدرات"='B' then 'العرض أو الترويج' when "المخدرات"='C' then 'المتاجرة' when "المخدرات"='D' then 'نقل أو إستراد' end) "طبيعة التهمة","الجهة","الجنس",
                 "وضعية المحبوس","الفئة",sta.name "ولاية الإقامة","الجنسية",count(distinct detention_id) "عدد المحبوسين" from finals 
                inner join dgapr_detention det on det.id =detention_id
                inner join res_company res1 on res1.id =establishment_id
                inner join res_company res2 on res1.court_id=res2.id 
                left join res_country_state sta on sta.id=det.residence_state
                where "المخدرات" is not null group by res2.code,res1.code,res2.name,(case when det.recidivist='P' then 'إبتدائي' when det.recidivist='R' then 'إنتكاسي' else 'ذو سوابق' end),res1.name, "طبيعة التهمة","الجهة","الجنس","وضعية المحبوس","الفئة",sta.name,"الجنسية"

""",
        "params": []  },
    "TEMPPORARY_DETENTION" :{
        "sql": """with new_statuses as (select id,code,name,(case when code='p' then 'D' else statuses_category end ) statuses_category,
                    (case when code='7' then 1
                                when  code='b' then 2
                                when  code='3' then 3
                                when  code='t' then 4
                                when  code='s' then 5
                                when  code='c' then 6
                                when  code='m' then 7
                                when  code='n' then 8
                                when  code='1' then 9
                                when  code='5' then 10
                                when  code='6' then 11
                                when  code='v' then 12
                                when  code='q' then 13
                                when  code='9' then 14
                                when  code='d' then 15
                                when  code='2' then 16
                                when  code='l' then 17
                                when  code='r' then 18
                                when  code='k' then 19
                                when  code='15' then 20
                                when  code='o' then 21
                                when  code='8' then 22
                                when  code='z' then 23
                                when  code='h' then 24
                                when  code='13' then 25
                                when  code='14' then 26
                                when  code='4' then 27
                                when  code='g' then 28
                                when  code='e' then 29
                                when  code='16' then 30
                                when  code ='i' then 31
                                when  code ='w'  then 32
                                when  code ='u'  then 33
                                when  code ='10'  then 34
                                when  code='j' then 35
                                when  code='G' then 36
                                when  code='12' then 37
                                when  code='y' then 38
                                when  code='p' then 39	
                                end) levels
                    
                    from dgapr_case_statuses order by statuses_category ),
                    case_statuses as (select * from new_statuses where levels is not null order by levels),
                    ll as (select distinct identity_id,detention_beginning_date,max(arrival_date) arrival_date from dgapr_detention inner join dgapr_detained_identity on identity_id=dgapr_detained_identity.id
                    where date(effective_release_date)=$1 and release_type_id =2 group by identity_id,detention_beginning_date),
                    
                    det1 as (select distinct identity_id,detention_beginning_date from ll except select identity_id,detention_beginning_date from dgapr_detention where effective_release_date is null or release_type_id  <>2),
                    
                    
                    det as (select ll.identity_id , ll.arrival_date from  ll inner join det1 on ll.identity_id=det1.identity_id and ll.detention_beginning_date=det1.detention_beginning_date),
                    detention_all1 as ((select distinct dgapr_detention.id detention_id
                    from dgapr_detention  
                    where 
                     (date(arrival_date)<=$1 and date(effective_release_date)>$1) 
                     or  (date(arrival_date)<=$1 and effective_release_date is null )
                     ) 
                     union
                     (select distinct dgapr_detention.id detention_id from dgapr_detention  inner join det on dgapr_detention.identity_id=det.identity_id and  dgapr_detention.arrival_date=det.arrival_date
                    
                     )
                     ) ,
                     status as (select distinct detention_all1.detention_id ,case_id,min(levels ) levels from detention_all1 inner join dgapr_case cs on cs.detention_id=detention_all1.detention_id
                     inner join dgapr_case_status css on  css.id=current_status
                     inner join case_statuses on case_statuses.id=case_statuses_id
                     where  case_status_start_date<=$1 and (case_status_end_date is null or case_status_end_date>$1) group by detention_all1.detention_id,case_id),
                     statuses as (select * from status  where levels in (1,2,3,4)),
                     min_date as(select statuses.detention_id,statuses.levels,min(case_status_start_date) case_status_start_date from statuses inner join dgapr_case 
                     inner join dgapr_case_status on dgapr_case_status.case_id=dgapr_case.id
                     on statuses.case_id=dgapr_case.id group by statuses.detention_id,statuses.levels),
                     nbr_days as (select distinct detention_id,levels ,$1-date(case_status_start_date) number_days from min_date),
                     f as (select detention_id,name,(case when (number_days/30)<=4 then 'أقل من أو يساوي 4 أشهر' when (number_days/30)<=8 and (number_days/30)>4 then 'من 4 إلى 8 أشهر' when (number_days/30)<=12 and (number_days/30)>8 then 'من 8 إلى 12 شهر' else 'أكثر من سنة' end) period from nbr_days inner join case_statuses on case_statuses.levels=nbr_days.levels)
                     select name "الوضعية",period "المدة",count(distinct detention_id) "عدد المحبوسين" from f group by name,period
                        """,
                          "params": ["date_1"] },
    "DURATION_OF_SENTENCE" :{
         "sql":"""with 
                    new_sentence as (select s.* ,(case when code='p' then 2 when code='m' then 3 else '1' end ) sentence_level from dgapr_sentence_nature s),
                    ll as (select distinct identity_id,detention_beginning_date,max(arrival_date) arrival_date from dgapr_detention inner join dgapr_detained_identity on identity_id=dgapr_detained_identity.id
                    where date(effective_release_date)=date(now()) and release_type_id =2 group by identity_id,detention_beginning_date),
                    
                    det1 as (select distinct identity_id,detention_beginning_date from ll except select identity_id,detention_beginning_date from dgapr_detention where effective_release_date is null or release_type_id  <>2),
                    
                    
                    det as (select ll.identity_id , ll.arrival_date from  ll inner join det1 on ll.identity_id=det1.identity_id and ll.detention_beginning_date=det1.detention_beginning_date),
                    detention_all1 as ((select distinct dgapr_detention.id detention_id
                    from dgapr_detention  
                    where 
                     (date(arrival_date)<=date(now()) and date(effective_release_date)>now()) 
                     or  (date(arrival_date)<=date(now()) and effective_release_date is null )
                     ) 
                     union
                     (select distinct dgapr_detention.id detention_id from dgapr_detention  inner join det on dgapr_detention.identity_id=det.identity_id and  dgapr_detention.arrival_date=det.arrival_date
                    
                     )
                     ) ,
                     f1 as (select distinct detention_all1.detention_id,max(sentence_level) sentence_level from detention_all1 inner join dgapr_case on detention_all1.detention_id=dgapr_case.detention_id
                     inner join dgapr_judgment on dgapr_judgment.id=current_judgment 
                     inner join new_sentence on new_sentence.id=judgment_sentence_nature_id group by detention_all1.detention_id),
                     finals as (select distinct detention_all1.detention_id,detention_beginning_date,prospective_release_date, sentence_level,ca.id,
                     ((years_number*365)+(months_number*30)+(days_number)) number_days ,recidivist from detention_all1 inner join dgapr_detention d on d.id=detention_id
                    inner join dgapr_case ca on ca.detention_id=detention_all1.detention_id
                    inner join dgapr_case_status on dgapr_case_status.id=current_status
                    inner join dgapr_judgment jud on jud.id=ca.current_judgment
                    inner join f1 on f1.detention_id=detention_all1.detention_id
                    where detained_status='C'),
                    finals1 as (select distinct detention_id,detention_beginning_date,prospective_release_date, sentence_level,recidivist, sum(number_days) number_days from finals 
                    group by detention_id,detention_beginning_date,prospective_release_date, sentence_level,recidivist  ),
                    f as (select detention_id,(case when recidivist='A' then 'ذو سوابق' when recidivist='P' then 'إبتدائي' else 'إنتكاسي' end) "طبيعة الإعتياد",
                    (case 
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))<=180 then 'أقل من أو يساوي 6 أشهر' 
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))>180 and date(prospective_release_date)-date(date(detention_beginning_date))<=365 then 'من 6 أشهر إلى سنة'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))>365 and date(prospective_release_date)-date(date(detention_beginning_date))<=731 then 'من سنة إلى سنتين'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))>730 and date(prospective_release_date)-date(date(detention_beginning_date))<=1096 then 'من سنتين إلى 3 سنوات'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))>1096 and date(prospective_release_date)-date(date(detention_beginning_date))<=1826 then 'من 3 إلى 5 سنوات'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))>1826 and date(prospective_release_date)-date(date(detention_beginning_date))<=3653 then 'من 5 إلى 10 سنوات'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))>3653 and date(prospective_release_date)-date(date(detention_beginning_date))<7305 then 'من 10الى 20 سنة'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(detention_beginning_date))>=7305 and date(prospective_release_date)-date(date(detention_beginning_date))<=10958 then 'من 20 الى 30 سنة'
                    when sentence_level=2 and prospective_release_date is  null and prospective_release_date is null then 'السجن المؤبد'
                    when sentence_level=3 and prospective_release_date is  null and prospective_release_date is null then 'الإعدام'
                    else 'أكثر من 30 سنة'
                    end) "مدة العقوبة" 
                    ,(case 
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))<=180 then 'أقل من أو يساوي 6 أشهر' 
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))>180 and date(prospective_release_date)-date(date(now()))<=365 then 'من 6 أشهر إلى سنة'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))>365 and date(prospective_release_date)-date(date(now()))<=731 then 'من سنة إلى سنتين'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))>730 and date(prospective_release_date)-date(date(now()))<=1096 then 'من سنتين إلى 3 سنوات'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))>1096 and date(prospective_release_date)-date(date(now()))<=1826 then 'من 3 إلى 5 سنوات'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))>1826 and date(prospective_release_date)-date(date(now()))<=3653 then 'من 5 إلى 10 سنوات'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))>3653 and date(prospective_release_date)-date(date(now()))<7305 then 'من 10الى 20 سنة'
                    when sentence_level=1 and prospective_release_date is not null and date(prospective_release_date)-date(date(now()))>=7305 and date(prospective_release_date)-date(date(now()))<=10958 then 'من 20 الى 30 سنة'
                    when sentence_level=2 and prospective_release_date is  null and prospective_release_date is null then 'السجن المؤبد'
                    when sentence_level=3 and prospective_release_date is  null and prospective_release_date is null then 'الإعدام'
                    else 'أكثر من 30 سنة'
                    end) "باقي العقوبة"
                    from finals1)
                    select res2.code "رمز المجلس",res1.code "رمز المؤسسة",res2.name "إسم المجلس",res1.name "إسم المؤسسة","طبيعة الإعتياد" ,"مدة العقوبة" , "باقي العقوبة",count(distinct detention_id) "عدد المحبوسين" from f 
                    inner join dgapr_detention det on det.id =detention_id
                    inner join res_company res1 on res1.id =establishment_id
                    inner join res_company res2 on res1.court_id=res2.id group by res2.code,res1.code,res2.name,res1.name,"طبيعة الإعتياد","مدة العقوبة" ,"باقي العقوبة"
                    order by res2.code,res1.code
                        """,
                          "params": []  }
    
}
