SDRS_QUERY="""with sex_category as (
select 
-- First query columns
(select  count(distinct det.id)  from dgapr_detention det where  extract(year from effective_release_date)=extract(year from now())  and release_type_id in (25)) "الافراج المشروط لهذه السنة",

 (with aa as (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where
 request_category_id in(34,36) and  (current_judgment is not null or (current_judgment is null and (release_type_id is null ))))
 select 
 count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and release_type_id=25) "مفرج عنهم"
 
 from aa where request_category_id=34) "قسم/غرفة تطبيق العقوبات",
(select  count(distinct det.id)  from dgapr_detention det where  extract(year from arrival_date)=extract(year from now())  and entry_type in (1)) "إلغاء الإفراج المشروط",
(with aa as (select distinct identity_id,date(effective_release_date) effective_release_date,  (date(prospective_release_date)::date-date(effective_release_date)::date) "عدد الأيام المتبقية من العقوبة"  from dgapr_detention det where release_type_id=25 and extract(year from effective_release_date)=2024),
                bb as ( select distinct comp.code "رمز المؤسسة",comp.name "المؤسسة",det.detention_number"رقم السجن",arabic_last_name "اللقب",arabic_first_name "الإسم",aa.effective_release_date "تاريخ الافراج المشروط",
                 date(det.detention_beginning_date) "تاريخ العودة", "عدد الأيام المتبقية من العقوبة",(date(arrival_date)::date-date(aa.effective_release_date)::date) "عدد الأيام المقضاة خارج المؤسسة",
                 current_charge "التهمة",comt.name "أمر الإيداع",css.name "الوضعية",date(judgment_date) "تاريخ الحكم",judgment_decision "الحكم"

                     from dgapr_detention det  inner join aa on aa.identity_id=det.identity_id and date(arrival_date)>date(aa.effective_release_date) and det.effective_release_date is null and entry_type<>1
                 inner join dgapr_detained_identity ident on ident.id=aa.identity_id 
                inner join res_company comp on comp.id=establishment_id
                left join dgapr_case ca on ca.detention_id =det.id 
                left  join dgapr_case_status cs on cs.id=current_status 
                left join dgapr_case_statuses css on css.id=case_statuses_id
                left join dgapr_committal_order comt on comt.id=committal_order_id
                left join dgapr_judgment ju on ju.id=current_judgment),
dd as (select distinct "رقم السجن" from bb where "أمر الإيداع"   like '%مشروط%' or "عدد الأيام المتبقية من العقوبة"<="عدد الأيام المقضاة خارج المؤسسة")
select count(distinct "رقم السجن") from bb where "رقم السجن" not in (select "رقم السجن" from dd)
) "المتواجدون بعد الإفراج المشروط",

(select count(distinct detention_id) "عدد المحبوسين" from dgapr_exit inner join dgapr_temporary_release on dgapr_temporary_release.id=temp_rel_id
inner join dgapr_detention det on det.id=dgapr_exit.detention_id where   extract(year from exit_date)=extract(year from now()) and temp_rel_id=2) "م.من اجازة خروج لهذه السنة",
(select count(distinct detention_id) "عدد المحبوسين" from dgapr_exit inner join dgapr_temporary_release on dgapr_temporary_release.id=temp_rel_id
inner join dgapr_detention det on det.id=dgapr_exit.detention_id where   date(exit_date)=date(now()) and temp_rel_id=2) "م.من اجازة خروج لهذا اليوم",
(with aa as (select distinct detention_id,count(distinct exit_date) from dgapr_exit   where extract(year from exit_date)=extract(year from now()) and temp_rel_id=2
group by detention_id having count(distinct exit_date)>1) 
select count(distinct detention_id) from aa) "إستفادة أكثر من مرة",
(with aa as(select distinct det.detention_number,prospective_release_date,max(exit_date) exit_date from dgapr_exit inner join dgapr_temporary_release on dgapr_temporary_release.id=temp_rel_id
inner join dgapr_detention det on det.id=dgapr_exit.detention_id where   effective_entry_date is null and temp_rel_id=2 and detained_status='C'
and extract(year from exit_date)=extract(year from now()) and (release_type_id is null)group by det.detention_number,prospective_release_date)
select distinct count(distinct detention_number) from aa where  (now()::date - exit_date::date>10) and ("prospective_release_date"::date - exit_date::date>10))"عدم الرجوع من الإجازة لهذه السنة",

(select count(distinct detention_id)  from dgapr_exit inner join dgapr_temporary_release on dgapr_temporary_release.id=temp_rel_id
inner join dgapr_detention det on det.id=dgapr_exit.detention_id where   date(exit_date)<=date(now()) and temp_rel_id=2 and effective_entry_date is null and effective_release_date is null) "المتواجدون في اجازة حاليا",
(select count(distinct detention_id) "عدد المحبوسين" from dgapr_exit inner join dgapr_temporary_release on dgapr_temporary_release.id=temp_rel_id
inner join dgapr_detention det on det.id=dgapr_exit.detention_id where   date(exit_date)=date(now()) and temp_rel_id=3) "م.من الحرية النصفية لهذا اليوم",
(select count(distinct detention_id) "عدد المحبوسين" from dgapr_exit inner join dgapr_temporary_release on dgapr_temporary_release.id=temp_rel_id
inner join dgapr_detention det on det.id=dgapr_exit.detention_id where   extract(year from exit_date)=extract(year from now()) and temp_rel_id=3) "م.من الحرية النصفية لهذه السنة",

-- Second query columns (now each is a separate subquery)
(select count(distinct request_id) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "الملفات مقدمة لقسم ت.ع",

(select count(distinct detention_folder_id) filter(where current_judgment is not null) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "الملفات المفصول فيها امام ق.ت.ع",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted') from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "الملفات المقبولة امام ق.ت.ع",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='refused') from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "الملفات المرفوضة امام ق.ت.ع",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and release_type_id=25) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "مفرج عنهم_2",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and release_type_id<>25 and release_type_id is not null) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "مفرج عنهم بصيغة أخرى",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and (status='أجل الاستئناف' or status is null or status='الحكم النهائي') and release_type_id is null) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "اجال استئناف امام غ.ت.ع",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and (status='الاستئناف' or status='استئناف حكم جزائي') and release_type_id is null) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "استئناف امام غ.ت.ع",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and status='أجل الطعن بالنقض' and release_type_id is null) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "اجال الطعن امام المحكمة العليا",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and status='الطعن بالنقض' and release_type_id is null) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "الطعن بالنقض امام المحكمة العليا",

(select count(distinct detention_folder_id) filter(where current_judgment is not null and judgment_state='accepted' and release_type_id=25 and effective_release_date::date=now()::date) from (select distinct dgapr_reintegration_request_detained.id request_id ,request_category_id,detention_folder_id,det.detention_number,current_judgment,judgment_state,css.name status,release_type_id,effective_release_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id
 where request_category_id in(34,36) and (current_judgment is not null or (current_judgment is null and (release_type_id is null)))) aa where request_category_id=34) "المفرج عنهم اليوم"
)
select * from sex_category""" "استعلام لوحة البيانات الخاصة بالميديرية الفرعية لبرامج اعادة الادماج "




SDFE_QUERY="""with max_year as (
    select 
        max(split_part(school_year,'/',2)) years_1,
        max(split_part(school_year,'/',2))::int-1 years_2 
    from dgapr_group
),
bb as (
    select distinct 
        identity_id,
        (case 
            when gr.group_type='E' then 'تعليم'
            when gr.group_type='F' then 'تكوين مهني'
            when gr.group_type='QH' and gr.class_type='1' then 'حفظ القران'
            when gr.group_type='QH' and gr.class_type='2' then 'حفظ الحديث'
            else 'بدون فوج'
        end) "نوع التكوين",
        sty.study_type_description "مراحل التعليم",
        (case
            when gr.group_level='1' and study_type_description <> 'محو الأمية' then 'المستوى الاول'
            when gr.group_level='2' and study_type_description <> 'محو الأمية' then 'المستوى الثاني'
            when gr.group_level='3' and study_type_description <> 'محو الأمية' then 'المستوى الثالث'
            when gr.group_level='4' then 'المستوى الرابع'
            when gr.group_level='5' then 'المستوى الخامس'
            when gr.group_level='6' then 'المستوى السادس'
            when gr.group_level='7' then 'المستوى السابع'
            when gr.group_level='1' and study_type_description = 'محو الأمية' then 'الطور الأول'
            when gr.group_level='2' and study_type_description = 'محو الأمية' then 'الطور الثاني'
            when gr.group_level='3' and study_type_description = 'محو الأمية' then 'الطور الثالث'
        end) "مستوى الدراسي",
        (case 
            when gr.quran_level='1' then 'من 0 إلى 5 أحزاب'
            when gr.quran_level='2' then 'من 5 إلى 10 أحزاب'
            when gr.quran_level='3' then 'من 10 إلى 15 حزب'
            when gr.quran_level='4' then 'من 15 إلى 20 حزب'
            when gr.quran_level='5' then 'من 20 إلى 25 حزب'
            when gr.quran_level='6' then 'من 25 إلى 30 حزب'
            when gr.quran_level='7' then 'من 30 إلى 35 حزب'
            when gr.quran_level='8' then 'من 35 إلى 40 حزب'
            when gr.quran_level='9' then 'من 40 إلى 45 حزب'
            when gr.quran_level='10' then 'من 45 إلى 50 حزب'
            when gr.quran_level='11' then 'من 50 إلى 55 حزب'
            when gr.quran_level='12' then 'من 55 إلى 60 حزب'
            when gr.hadit_level='1' then 'من 0 إلى 10 أحاديث'
            when gr.hadit_level='2' then 'من 10 إلى 20 حديث'
            when gr.hadit_level='3' then 'من 20 إلى 30 حديث'
            when gr.hadit_level='4' then 'من 30 إلى 40 حديث'
        end) "مستوى الحفظ",
        (case when formation_end_date is null then 'المزاولون'
        else 'المتوقفون' end) "مزاول/متوقف"
    from dgapr_detention det 
    inner join dgapr_suit_form sf on sf.detention_id=det.id 
    inner join dgapr_group gr on gr.id=sf.group_id 
    left join dgapr_study_type sty on sty.id=gr.study_type_id
    inner join max_year on (
        (gr.school_year like '%'|| years_1 || '%' or gr.school_year like '%'|| years_2 || '%') 
        and gr.group_type in ('E','F')
    ) or (
        gr.group_type='QH' 
        and extract(year from start_date_formation) in (extract(year from now())-1, extract(year from now()))
    )
),
max_year_exam as (
    select 
        (case when max(year)::int > extract(year from now()) then (max(year)::int-1)::char(4) end) year_1,
        max(year) year_2 
    from dgapr_examination
),
aa as (
    select distinct 
        ex.study_type_description,
        ext.exam_type_description,
        (case
            when name_level='1P' then 'الطور الاول'
            when name_level='2P' then 'الطور الثاني'
            when name_level='3P' then 'الطور الثالث'
            when name_level='1' then 'الاول'
            when name_level='2' then 'الثاني'
            when name_level='3' then 'الثالث'
            when name_level='4' then 'الرابع'
            when name_level='5' then 'الخامس'
            when name_level='6' then 'السادس'
            when name_level='7' then 'السابع'
        end) name_level, 
        detention_id 
    from dgapr_examination ex 
    inner join dgapr_exam_type ext on ext.id=ex.exam_type_id
    inner join dgapr_exam_registration exr on ex.id=exr.examination_id
    inner join max_year_exam on max_year_exam.year_1=ex.year or max_year_exam.year_2=ex.year
    inner join dgapr_study_level stl on stl.id = ex.study_level_id
),
bb_exam as (
    select distinct 
        study_type_description,
        exam_type_description,
        name_level,
        count(distinct detention_id) 
    from aa 
    group by study_type_description, exam_type_description, name_level 
    order by study_type_description, exam_type_description, name_level
),
cc as (
    select distinct 
        study_type_description,
        exam_type_description,
        (case
            when study_type_description='محو الأمية' and name_level like '%ثاني%' then 'الطور الثاني'
            when study_type_description='محو الأمية' and name_level like '%ول%' then 'الطور الأول'
            when study_type_description='محو الأمية' and name_level like '%ثالث%' then 'الطور الثالث'
            else name_level
        end) name_level, 
        "count" 
    from bb_exam
),
dd as (
    select distinct 
        study_type_description,
        exam_type_description,
        name_level, 
        sum("count") "counts" 
    from cc 
    group by study_type_description, exam_type_description, name_level 
    order by study_type_description, exam_type_description, name_level
)
select 
    count(distinct identity_id) filter(where "نوع التكوين"='تكوين مهني')::int "المسجلين في التكوين",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم')::int "المسجلين في العليم",
    count(distinct identity_id) filter(where "نوع التكوين"='حفظ القران')::int "المسجلين في حفظ القران",
    count(distinct identity_id) filter(where "نوع التكوين"='حفظ الحديث')::int "المسجلين في حفظ الحديث",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='محو الأمية')::int "المسجلين في محو الأمية",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='إبتدائي')::int "المسجلين في الإبتدائي",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='متوسط')::int "المسجلين في المتوسط",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='ثانوي')::int "المسجلين في الثانوي",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='جامعي')::int "المسجلين في الجامعة",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 0 إلى 5 أحزاب')::int "م.من 0 إلى 5 أحزاب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 5 إلى 10 أحزاب')::int "م.من 5 إلى 10 أحزاب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 10 إلى 15 حزب')::int "م.من 10 إلى 15 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 15 إلى 20 حزب')::int "م.من 15 إلى 20 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 20 إلى 25 حزب')::int "م.من 20 إلى 25 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 25 إلى 30 حزب')::int "م.من 25 إلى 30 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 30 إلى 35 حزب')::int "م.من 30 إلى 35 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 35 إلى 40 حزب')::int "م.من 35 إلى 40 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 45 إلى 50 حزب')::int "م.من 45 إلى 50 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 50 إلى 55 حزب')::int "م.من 50 إلى 55 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 55 إلى 60 حزب')::int "م.من 55 إلى 60 حزب",

    count(distinct identity_id) filter(where "مستوى الحفظ"='من 0 إلى 10 أحاديث')::int "م.من 0 إلى 10 أحاديث",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 10 إلى 20 حديث')::int "م.من 10 إلى 20 حديث",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 20 إلى 30 حديث')::int "م.من 20 إلى 30 حديث",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 30 إلى 40 حديث')::int "م.من 30 إلى 40 حديث",

    count(distinct identity_id) filter(where "نوع التكوين"='تكوين مهني' and "مزاول/متوقف"='المزاولون')::int "مز.التكوين",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مزاول/متوقف"='المزاولون')::int "مز.التعليم",
    count(distinct identity_id) filter(where "نوع التكوين"='حفظ القران' and "مزاول/متوقف"='المزاولون')::int "مز.حفظ القران",
    count(distinct identity_id) filter(where "نوع التكوين"='حفظ الحديث' and "مزاول/متوقف"='المزاولون')::int "مز. حفظ الحديث",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='محو الأمية' and "مزاول/متوقف"='المزاولون')::int "مز. محو الأمية",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='إبتدائي' and "مزاول/متوقف"='المزاولون')::int "مز. الإبتدائي",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='متوسط' and "مزاول/متوقف"='المزاولون')::int "مز.المتوسط",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='ثانوي' and "مزاول/متوقف"='المزاولون')::int "مز.الثانوي",
    count(distinct identity_id) filter(where "نوع التكوين"='تعليم' and "مراحل التعليم"='جامعي' and "مزاول/متوقف"='المزاولون')::int "مز.الجامعي",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 0 إلى 5 أحزاب' and "مزاول/متوقف"='المزاولون' )::int "مز.من 0 إلى 5 أحزاب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 5 إلى 10 أحزاب' and "مزاول/متوقف"='المزاولون')::int "مز.من 5 إلى 10 أحزاب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 10 إلى 15 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 10 إلى 15 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 15 إلى 20 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 15 إلى 20 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 20 إلى 25 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 20 إلى 25 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 25 إلى 30 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 25 إلى 30 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 30 إلى 35 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 30 إلى 35 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 35 إلى 40 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 35 إلى 40 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 45 إلى 50 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 45 إلى 50 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 50 إلى 55 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 50 إلى 55 حزب",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 55 إلى 60 حزب' and "مزاول/متوقف"='المزاولون')::int "مز.من 55 إلى 60 حزب",

    count(distinct identity_id) filter(where "مستوى الحفظ"='من 0 إلى 10 أحاديث' and "مزاول/متوقف"='المزاولون')::int "مز.من 0 إلى 10 أحاديث",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 10 إلى 20 حديث' and "مزاول/متوقف"='المزاولون')::int "مز.من 10 إلى 20 حديث",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 20 إلى 30 حديث' and "مزاول/متوقف"='المزاولون')::int "مز.من 20 إلى 30 حديث",
    count(distinct identity_id) filter(where "مستوى الحفظ"='من 30 إلى 40 حديث' and "مزاول/متوقف"='المزاولون')::int "مز.من 30 إلى 40 حديث",

    -- نتائج الاستعلام الثاني مع تحويل إلى int
    (select sum(counts)::int from dd where exam_type_description='إثبات المستوى') "إثبات المستوى",
    (select sum(counts)::int from dd where exam_type_description='شهادة التعليم المتوسط') "شهادة التعليم المتوسط",
    (select sum(counts)::int from dd where exam_type_description=' شهادة البكالوريا') "شهادة البكالوريا",
    (select sum(counts)::int from dd where study_type_description='ثانوي' and exam_type_description=' شهادة البكالوريا' and name_level='الثالث') "ثانوي-شهادة البكالوريا",
    (select sum(counts)::int from dd where study_type_description='ثانوي' and exam_type_description='إثبات المستوى' and name_level='الثالث') "إثبات المستوى الثالثة ثانوي",
    (select sum(counts)::int from dd where study_type_description='ثانوي' and exam_type_description='إثبات المستوى' and name_level='الثاني') "إثبات المستوى الثانية ثانوي",
    (select sum(counts)::int from dd where study_type_description='ثانوي' and exam_type_description='إثبات المستوى' and name_level='الاول') "إثبات المستوى الأولى ثانوي",

    (select sum(counts)::int from dd where study_type_description='متوسط' and exam_type_description='شهادة التعليم المتوسط' and name_level='الرابع') "متوسط-شهادة التعليم المتوسط",
    (select sum(counts)::int from dd where study_type_description='متوسط' and exam_type_description='إثبات المستوى' and name_level='الرابع') "إثبات المستوى الرابعة متوسط",
    (select sum(counts)::int from dd where study_type_description='متوسط' and exam_type_description='إثبات المستوى' and name_level='الثالث') "إثبات المستوى الثالثة متوسط",
    (select sum(counts)::int from dd where study_type_description='متوسط' and exam_type_description='إثبات المستوى' and name_level='الثاني') "إثبات المستوى الثانية متوسط",
    (select sum(counts)::int from dd where study_type_description='متوسط' and exam_type_description='إثبات المستوى' and name_level='الاول') "إثبات المستوى الأولى متوسط",

    (select sum(counts)::int from dd where study_type_description='محو الأمية' and exam_type_description='إثبات المستوى' and name_level='الطور الثالث') "إثبات المشتوى الطور الثالث",
    (select sum(counts)::int from dd where study_type_description='محو الأمية' and exam_type_description='إثبات المستوى' and name_level='الطور الثاني') "إثبات المستوى الطور الثاني",
    (select sum(counts)::int from dd where study_type_description='محو الأمية' and exam_type_description='إثبات المستوى' and name_level='الطور الأول') "إثبات المستوى الطور الأول"

from bb"""             "المديرية الفرعية للتكوين والتشغيل"
revoking_parole=""" select  distinct comp.code "رمز المؤسسة",comp.name "إسم المؤسسة",det.detention_number "رقم السجن",arabic_last_name "اللقب",arabic_first_name "الإسم",
                        date(det.arrival_date) "تاريخ الدخول", current_charge "التهمة"  from dgapr_detention det 
                        left join dgapr_detained_identity ident on ident.id=det.identity_id
                        left join dgapr_case ca on ca.detention_id=det.id 
                        inner join res_company comp on comp.id=establishment_id
                        where  extract(year from arrival_date)=extract(year from now())  and entry_type in (1) """    "إلغاء الافراج المشروط"




return_after_lib_condi="""with aa as (select distinct establishment_id etab_out,identity_id,detention_number as out_detention_number,date(effective_release_date) effective_release_date,  (date(prospective_release_date)::date-date(effective_release_date)::date) "عدد الأيام المتبقية من العقوبة"  from dgapr_detention det where release_type_id=25 and extract(year from effective_release_date)>=2024),

 bb as ( select distinct comp.code "رمز المؤسسة",comp1.name "المؤسسة المستفيد فيها",out_detention_number "رقم السجن القديم",comp.name "المؤسسة المتاجد فيها حاليا",det.detention_number"رقم السجن",arabic_last_name "اللقب",arabic_first_name "الإسم",aa.effective_release_date "تاريخ الافراج المشروط",
                 date(det.detention_beginning_date) "تاريخ العودة", "عدد الأيام المتبقية من العقوبة",(date(arrival_date)::date-date(aa.effective_release_date)::date) "عدد الأيام المقضاة خارج المؤسسة",
                 current_charge "التهمة",comt.name "أمر الإيداع",css.name "الوضعية",date(judgment_date) "تاريخ الحكم",judgment_decision "الحكم"
                
                     from dgapr_detention det  inner join aa on aa.identity_id=det.identity_id and date(arrival_date)>date(aa.effective_release_date) and det.effective_release_date is null and entry_type<>1
                 inner join dgapr_detained_identity ident on ident.id=aa.identity_id 
                inner join res_company comp on comp.id=establishment_id
                inner join res_company comp1 on comp1.id=etab_out
                left join dgapr_case ca on ca.detention_id =det.id 
                left  join dgapr_case_status cs on cs.id=current_status 
                left join dgapr_case_statuses css on css.id=case_statuses_id
                left join dgapr_committal_order comt on comt.id=committal_order_id
                left join dgapr_judgment ju on ju.id=current_judgment
                ) ,
                
dd as (select distinct "رقم السجن" from bb where "أمر الإيداع"   like '%مشروط%' or "عدد الأيام المتبقية من العقوبة"<="عدد الأيام المقضاة خارج المؤسسة")
select * from bb where "رقم السجن" not in (select "رقم السجن" from dd)
"""           "المتواجدين بعد الافراج المشروط "



list_new_cond="""with aa as (select distinct det.identity_id identity_id,max(arrival_date) arrival_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id

 where
 
 request_category_id =34 and current_judgment is not null and judgment_state='accepted' and count_judgments<=1 and (extract(year from effective_release_date)>=2026 or extract(year from judgment_date)>=2026) group by det.identity_id),
 a1 as (select distinct establishment_id from dgapr_detention where effective_release_date is null),
 bb as (select court.code,court.name "الجهة القضائية",etab.name "المؤسسة", count(distinct aa.identity_id) "العدد حسب المؤسسة" from aa inner join dgapr_detention det on det.identity_id=aa.identity_id and aa.arrival_date=det.arrival_date 
 right join a1 on det.establishment_id=a1.establishment_id
 inner join res_company etab on etab.id=a1.establishment_id
 inner join res_company court on court.id=etab.court_id    group by court.code,"الجهة القضائية","المؤسسة" order by court.code),
 cc as (select "row_number"()OVER(ORDER BY court.code) "الرقم",court.code, count(distinct aa.identity_id) "العدد حسب المجلس" from aa inner join dgapr_detention det on det.identity_id=aa.identity_id and aa.arrival_date=det.arrival_date 
 right join a1 on det.establishment_id=a1.establishment_id
 inner join res_company etab on etab.id=a1.establishment_id
 inner join res_company court on court.id=etab.court_id
   group by court.code order by court.code)
 select "الرقم","الجهة القضائية","العدد حسب المجلس","المؤسسة","العدد حسب المؤسسة" from cc inner join bb on bb.code=cc.code order by cc.code"""          " ق.ت.ع الملفات المقبولة أمام "





list_new_cond_n="""with aa as (select distinct det.identity_id identity_id,max(arrival_date) arrival_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id

 where
 
 request_category_id =34 and current_judgment is not null and judgment_state='refused' and count_judgments<=1 and (extract(year from effective_release_date)>=2026 or extract(year from judgment_date)>=2026) group by det.identity_id),
 a1 as (select distinct establishment_id from dgapr_detention where effective_release_date is null),
 bb as (select court.code,court.name "الجهة القضائية",etab.name "المؤسسة", count(distinct aa.identity_id) "العدد حسب المؤسسة" from aa inner join dgapr_detention det on det.identity_id=aa.identity_id and aa.arrival_date=det.arrival_date 
 right join a1 on det.establishment_id=a1.establishment_id
 inner join res_company etab on etab.id=a1.establishment_id
 inner join res_company court on court.id=etab.court_id    group by court.code,"الجهة القضائية","المؤسسة" order by court.code),
 cc as (select "row_number"()OVER(ORDER BY court.code) "الرقم",court.code, count(distinct aa.identity_id) "العدد حسب المجلس" from aa inner join dgapr_detention det on det.identity_id=aa.identity_id and aa.arrival_date=det.arrival_date 
 right join a1 on det.establishment_id=a1.establishment_id
 inner join res_company etab on etab.id=a1.establishment_id
 inner join res_company court on court.id=etab.court_id
   group by court.code order by court.code)
 select "الرقم","الجهة القضائية","العدد حسب المجلس","المؤسسة","العدد حسب المؤسسة" from cc inner join bb on bb.code=cc.code order by cc.code"""       "الملفات المرفوضة أمام ق.ت.ع"



list_new_cond_now="""with aa as (select distinct det.identity_id identity_id,max(arrival_date) arrival_date from dgapr_reintegration_request_detained
left join dgapr_judgment ju on ju.id =current_judgment
left join dgapr_case_status cs on current_status_judgment=cs.id or ju.current_status=cs.id
left join dgapr_case_statuses css on css.id=case_statuses_id
inner join dgapr_detention det on det.id=detention_folder_id

 where
 
 request_category_id =34 and current_judgment is not null and judgment_state='accepted' and count_judgments<=1 and release_type_id=25 and effective_release_date::date=now()::date group by det.identity_id),
 a1 as (select distinct establishment_id from dgapr_detention where effective_release_date is null),
 bb as (select court.code,court.name "الجهة القضائية",etab.name "المؤسسة", count(distinct aa.identity_id) "العدد حسب المؤسسة" from aa inner join dgapr_detention det on det.identity_id=aa.identity_id and aa.arrival_date=det.arrival_date 
 right join a1 on det.establishment_id=a1.establishment_id
 inner join res_company etab on etab.id=a1.establishment_id
 inner join res_company court on court.id=etab.court_id    group by court.code,"الجهة القضائية","المؤسسة" order by court.code),
 cc as (select "row_number"()OVER(ORDER BY court.code) "الرقم",court.code, count(distinct aa.identity_id) "العدد حسب المجلس" from aa inner join dgapr_detention det on det.identity_id=aa.identity_id and aa.arrival_date=det.arrival_date 
 right join a1 on det.establishment_id=a1.establishment_id
 inner join res_company etab on etab.id=a1.establishment_id
 inner join res_company court on court.id=etab.court_id
   group by court.code order by court.code)
 select "الرقم","الجهة القضائية","العدد حسب المجلس","المؤسسة","العدد حسب المؤسسة" from cc inner join bb on bb.code=cc.code order by cc.code"""      "المفرج عنهم اليوم "








vaca_sup_2="""select distinct comp.code "رمز المؤسسة",comp.name "إسم المؤسسة",det.detention_number "رقم السجن",arabic_last_name "اللقب",arabic_first_name "الإسم",count(distinct date(exit_date)) "الإستفادات" from dgapr_exit INNER JOIN dgapr_detention det on det.id=detention_id
            left join dgapr_detained_identity ident on ident.id=identity_id
            inner join res_company comp on comp.id=det.establishment_id 
             where extract(year from exit_date)=extract(year from now()) and temp_rel_id=2 group by comp.code ,comp.name ,det.detention_number,arabic_last_name,arabic_first_name
            having count(distinct date(exit_date))>1
            order by comp.code"""        "الاستفادة أكثر من مرة "




not_r_vac="""with aa as(select distinct comp.code "رمز المؤسسة",comp.name "إسم المؤسسة",det.detention_number "رقم السجن",arabic_last_name "اللقب",arabic_first_name "الإسم",max(exit_date) "تاريخ الإستفادة", prospective_release_date "تاريخ الإفرج" from dgapr_exit inner join dgapr_temporary_release on dgapr_temporary_release.id=temp_rel_id
                inner join dgapr_detention det on det.id=dgapr_exit.detention_id 
                inner join dgapr_detained_identity ident on ident.id=identity_id 
                inner join res_company comp on comp.id=det.establishment_id
                where   effective_entry_date is null and temp_rel_id=2 and extract(year from exit_date)=extract(year from now()) and (release_type_id is null or release_type_id in (13,31))  and (detained_status in ('C','R')) group by comp.code,comp.name,det.detention_number
                ,arabic_last_name,arabic_first_name,prospective_release_date)
                select distinct "رمز المؤسسة","إسم المؤسسة","رقم السجن","اللقب","الإسم",date("تاريخ الإستفادة") "تاريخ الإستفادة","تاريخ الإفرج" from aa where  (now()::date - "تاريخ الإستفادة"::date>11) and ("تاريخ الإفرج"::date-"تاريخ الإستفادة"::date>11)
               """              "عدم الرجوع من الاجازة لهذه السنة "